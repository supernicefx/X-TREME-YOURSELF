/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, ChangeEvent, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { generateSportsImage } from './services/geminiService';
import SportsCard from './components/PolaroidCard';
import { createCardSheet } from './lib/albumUtils';

const SPORTS = ['Skateboarding', 'Surfing', 'Snowboarding', 'BMX Biking', 'Rock Climbing', 'Motocross', 'Downhill Mountain Biking', 'Kite Surfing', 'Wakeboarding', 'Parkour'];

const GHOST_CARDS_CONFIG = [
  { initial: { x: "-150%", y: "-100%", rotate: -30 }, transition: { delay: 0.2 } },
  { initial: { x: "150%", y: "-80%", rotate: 25 }, transition: { delay: 0.4 } },
  { initial: { x: "-120%", y: "120%", rotate: 45 }, transition: { delay: 0.6 } },
  { initial: { x: "180%", y: "90%", rotate: -20 }, transition: { delay: 0.8 } },
  { initial: { x: "0%", y: "-200%", rotate: 0 }, transition: { delay: 0.5 } },
  { initial: { x: "100%", y: "150%", rotate: 10 }, transition: { delay: 0.3 } },
];


type ImageStatus = 'pending' | 'done' | 'error';
interface GeneratedImage {
    status: ImageStatus;
    url?: string;
    error?: string;
}

const primaryButtonClasses = "font-permanent-marker text-xl text-center text-black bg-yellow-400 py-3 px-8 rounded-sm transform transition-transform duration-200 hover:scale-105 hover:-rotate-2 hover:bg-yellow-300 shadow-[2px_2px_0px_2px_rgba(0,0,0,0.2)] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:bg-neutral-400";
const secondaryButtonClasses = "font-permanent-marker text-xl text-center text-white bg-white/10 backdrop-blur-sm border-2 border-white/80 py-3 px-8 rounded-sm transform transition-transform duration-200 hover:scale-105 hover:rotate-2 hover:bg-white hover:text-black";
const inputClasses = "font-permanent-marker text-2xl text-center text-black bg-neutral-100 py-3 px-6 rounded-sm w-full max-w-xs focus:outline-none focus:ring-4 focus:ring-yellow-400 placeholder:text-neutral-400";


const useMediaQuery = (query: string) => {
    const [matches, setMatches] = useState(false);
    useEffect(() => {
        const media = window.matchMedia(query);
        if (media.matches !== matches) {
            setMatches(media.matches);
        }
        const listener = () => setMatches(media.matches);
        window.addEventListener('resize', listener);
        return () => window.removeEventListener('resize', listener);
    }, [matches, query]);
    return matches;
};

function App() {
    const [uploadedImage, setUploadedImage] = useState<string | null>(null);
    const [playerName, setPlayerName] = useState<string>('');
    const [generatedImages, setGeneratedImages] = useState<Record<string, GeneratedImage>>({});
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isDownloading, setIsDownloading] = useState<boolean>(false);
    const [appState, setAppState] = useState<'idle' | 'image-uploaded' | 'generating' | 'results-shown'>('idle');
    const isMobile = useMediaQuery('(max-width: 768px)');


    const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onloadend = () => {
                setUploadedImage(reader.result as string);
                setAppState('image-uploaded');
                setGeneratedImages({}); // Clear previous results
            };
            reader.readAsDataURL(file);
        }
    };

    const handleGenerateClick = async () => {
        if (!uploadedImage || !playerName) return;

        setIsLoading(true);
        setAppState('generating');
        
        const initialImages: Record<string, GeneratedImage> = {};
        SPORTS.forEach(sport => {
            initialImages[sport] = { status: 'pending' };
        });
        setGeneratedImages(initialImages);

        const concurrencyLimit = 2; // Process two sports at a time
        const sportsQueue = [...SPORTS];

        const processSport = async (sport: string) => {
            try {
                const resultUrl = await generateSportsImage(uploadedImage, sport, playerName);
                setGeneratedImages(prev => ({
                    ...prev,
                    [sport]: { status: 'done', url: resultUrl },
                }));
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
                setGeneratedImages(prev => ({
                    ...prev,
                    [sport]: { status: 'error', error: errorMessage },
                }));
                console.error(`Failed to generate image for ${sport}:`, err);
            }
        };

        const workers = Array(concurrencyLimit).fill(null).map(async () => {
            while (sportsQueue.length > 0) {
                const sport = sportsQueue.shift();
                if (sport) {
                    await processSport(sport);
                }
            }
        });

        await Promise.all(workers);

        setIsLoading(false);
        setAppState('results-shown');
    };

    const handleRegenerateSport = async (sport: string) => {
        if (!uploadedImage || !playerName) return;

        // Prevent re-triggering if a generation is already in progress
        if (generatedImages[sport]?.status === 'pending') {
            return;
        }
        
        console.log(`Regenerating image for ${sport}...`);

        // Set the specific sport to 'pending' to show the loading spinner
        setGeneratedImages(prev => ({
            ...prev,
            [sport]: { status: 'pending' },
        }));

        // Call the generation service for the specific sport
        try {
            const resultUrl = await generateSportsImage(uploadedImage, sport, playerName);
            setGeneratedImages(prev => ({
                ...prev,
                [sport]: { status: 'done', url: resultUrl },
            }));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
            setGeneratedImages(prev => ({
                ...prev,
                [sport]: { status: 'error', error: errorMessage },
            }));
            console.error(`Failed to regenerate image for ${sport}:`, err);
        }
    };
    
    const handleReset = () => {
        setUploadedImage(null);
        setGeneratedImages({});
        setPlayerName('');
        setAppState('idle');
    };

    const handleDownloadIndividualImage = (sport: string) => {
        const image = generatedImages[sport];
        if (image?.status === 'done' && image.url) {
            const link = document.createElement('a');
            link.href = image.url;
            link.download = `xtreme-you-${sport}.jpg`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const handleDownloadCardSheet = async () => {
        setIsDownloading(true);
        try {
            const imageData = Object.entries(generatedImages)
                .filter(([, image]) => image.status === 'done' && image.url)
                .reduce((acc, [sport, image]) => {
                    acc[sport] = image!.url!;
                    return acc;
                }, {} as Record<string, string>);

            if (Object.keys(imageData).length < SPORTS.length) {
                alert("Please wait for all images to finish generating before downloading the card sheet.");
                return;
            }

            const albumDataUrl = await createCardSheet(imageData, playerName);

            const link = document.createElement('a');
            link.href = albumDataUrl;
            link.download = 'xtreme-you-card-sheet.jpg';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

        } catch (error) {
            console.error("Failed to create or download card sheet:", error);
            alert("Sorry, there was an error creating your card sheet. Please try again.");
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <main className="bg-black text-neutral-200 min-h-screen w-full flex flex-col items-center justify-center p-4 overflow-hidden relative">
            <div className="absolute top-0 left-0 w-full h-full bg-grid-white/[0.05]"></div>
            
            <div className="z-10 flex flex-col items-center justify-center w-full h-full flex-1 min-h-0">
                <div className="text-center mb-10">
                    <h1 className="text-6xl md:text-8xl font-permanent-marker font-bold text-neutral-100">X-treme You</h1>
                    <p className="font-permanent-marker text-neutral-300 mt-2 text-xl tracking-wide">Create your own extreme sports cards.</p>
                </div>

                {appState === 'idle' && (
                     <div className="relative flex flex-col items-center justify-center w-full">
                        {/* Ghost cards for intro animation */}
                        {GHOST_CARDS_CONFIG.map((config, index) => (
                             <motion.div
                                key={index}
                                className="absolute w-72 h-[32rem] rounded-md p-4 bg-neutral-100/10 blur-sm"
                                initial={config.initial}
                                animate={{
                                    x: "0%", y: "0%", rotate: (Math.random() - 0.5) * 20,
                                    scale: 0,
                                    opacity: 0,
                                }}
                                transition={{
                                    ...config.transition,
                                    ease: "circOut",
                                    duration: 2,
                                }}
                            />
                        ))}
                        <motion.div
                             initial={{ opacity: 0, scale: 0.8 }}
                             animate={{ opacity: 1, scale: 1 }}
                             transition={{ delay: 2, duration: 0.8, type: 'spring' }}
                             className="flex flex-col items-center"
                        >
                            <label htmlFor="file-upload" className="cursor-pointer group transform hover:scale-105 transition-transform duration-300">
                                 <SportsCard
                                     caption="Upload Photo"
                                     status="done"
                                 />
                            </label>
                            <input id="file-upload" type="file" className="hidden" accept="image/png, image/jpeg, image/webp" onChange={handleImageUpload} />
                            <p className="mt-8 font-permanent-marker text-neutral-500 text-center max-w-xs text-lg">
                                Click the card to upload your photo and become an X-treme sports star.
                            </p>
                        </motion.div>
                    </div>
                )}

                {appState === 'image-uploaded' && uploadedImage && (
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, type: 'spring' }}
                        className="flex flex-col items-center gap-6"
                    >
                         <SportsCard
                            imageUrl={uploadedImage} 
                            caption="Your Photo" 
                            status="done"
                         />
                         <div className="flex flex-col items-center gap-4 mt-4 w-full">
                            <input
                                type="text"
                                value={playerName}
                                onChange={(e) => setPlayerName(e.target.value)}
                                placeholder="Enter Your Name"
                                className={inputClasses}
                                maxLength={20}
                            />
                            <div className="flex items-center gap-4">
                                <button onClick={handleReset} className={secondaryButtonClasses}>
                                    Different Photo
                                </button>
                                <button onClick={handleGenerateClick} disabled={!playerName.trim()} className={primaryButtonClasses}>
                                    Generate Cards
                                </button>
                            </div>
                         </div>
                    </motion.div>
                )}

                {(appState === 'generating' || appState === 'results-shown') && (
                     <>
                        {isMobile ? (
                            <div className="w-full max-w-sm flex-1 overflow-y-auto mt-4 space-y-8 p-4">
                                {SPORTS.map((sport) => (
                                    <div key={sport} className="flex justify-center">
                                         <SportsCard
                                            playerName={playerName}
                                            caption={sport}
                                            status={generatedImages[sport]?.status || 'pending'}
                                            imageUrl={generatedImages[sport]?.url}
                                            error={generatedImages[sport]?.error}
                                            onRegenerate={handleRegenerateSport}
                                            onDownload={handleDownloadIndividualImage}
                                        />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="w-full max-w-7xl mt-4 px-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-4 justify-items-center">
                                    {SPORTS.map((sport, index) => (
                                        <motion.div
                                            key={sport}
                                            initial={{ opacity: 0, scale: 0.8, y: 50 }}
                                            animate={{ 
                                                opacity: 1, 
                                                scale: 1, 
                                                y: 0,
                                            }}
                                            transition={{ type: 'spring', stiffness: 100, damping: 20, delay: index * 0.1 }}
                                        >
                                            <SportsCard
                                                playerName={playerName}
                                                caption={sport}
                                                status={generatedImages[sport]?.status || 'pending'}
                                                imageUrl={generatedImages[sport]?.url}
                                                error={generatedImages[sport]?.error}
                                                onRegenerate={handleRegenerateSport}
                                                onDownload={handleDownloadIndividualImage}
                                            />
                                        </motion.div>
                                    ))}
                                </div>
                            </div>
                        )}
                         <div className="h-20 mt-4 flex items-center justify-center">
                            {appState === 'results-shown' && (
                                <div className="flex flex-col sm:flex-row items-center gap-4">
                                    <button 
                                        onClick={handleDownloadCardSheet} 
                                        disabled={isDownloading} 
                                        className={`${primaryButtonClasses}`}
                                    >
                                        {isDownloading ? 'Creating Sheet...' : 'Download All Cards'}
                                    </button>
                                    <button onClick={handleReset} className={secondaryButtonClasses}>
                                        Start Over
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </main>
    );
}

export default App;