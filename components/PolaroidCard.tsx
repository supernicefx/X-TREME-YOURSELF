/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../lib/utils';

type ImageStatus = 'pending' | 'done' | 'error';

interface SportsCardProps {
    imageUrl?: string;
    playerName?: string;
    caption: string;
    status: ImageStatus;
    error?: string;
    onRegenerate?: (caption: string) => void;
    onDownload?: (caption: string) => void;
}

const LoadingSpinner = () => (
    <div className="flex items-center justify-center h-full">
        <svg className="animate-spin h-8 w-8 text-neutral-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
    </div>
);

const ErrorDisplay = () => (
    <div className="flex items-center justify-center h-full">
         <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    </div>
);

const Placeholder = () => (
    <div className="flex flex-col items-center justify-center h-full text-neutral-600 group-hover:text-neutral-400 transition-colors duration-300">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="font-permanent-marker text-xl">Upload Photo</span>
    </div>
);


const SportsCard: React.FC<SportsCardProps> = ({ imageUrl, playerName, caption, status, error, onRegenerate, onDownload }) => {
    const [isImageLoaded, setIsImageLoaded] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    useEffect(() => {
        if (status === 'pending' || (status === 'done' && imageUrl)) {
            setIsImageLoaded(false);
        }
    }, [imageUrl, status]);


    const cardInnerContent = (
        <div className="w-full h-full bg-neutral-800 rounded-lg p-2 flex flex-col shadow-inner">
             <div className="w-full bg-black flex-grow relative overflow-hidden group rounded-md">
                {status === 'pending' && <LoadingSpinner />}
                {status === 'error' && <ErrorDisplay />}
                {status === 'done' && imageUrl && (
                    <>
                        <div className={cn(
                            "absolute top-2 right-2 z-20 flex flex-col gap-2 transition-opacity duration-300",
                             (isMobile ? "opacity-100" : "opacity-0 group-hover:opacity-100"),
                        )}>
                            {onDownload && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onDownload(caption);
                                    }}
                                    className="p-2 bg-black/50 rounded-full text-white hover:bg-black/75 focus:outline-none focus:ring-2 focus:ring-white"
                                    aria-label={`Download image for ${caption}`}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                    </svg>
                                </button>
                            )}
                             {onRegenerate && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onRegenerate(caption);
                                    }}
                                    className="p-2 bg-black/50 rounded-full text-white hover:bg-black/75 focus:outline-none focus:ring-2 focus:ring-white"
                                    aria-label={`Regenerate image for ${caption}`}
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.899 2.186l-1.42.71a5.002 5.002 0 00-8.479-1.554H10a1 1 0 110 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm12 14a1 1 0 01-1-1v-2.101a7.002 7.002 0 01-11.899-2.186l1.42-.71a5.002 5.002 0 008.479 1.554H10a1 1 0 110-2h6a1 1 0 011 1v6a1 1 0 01-1 1z" clipRule="evenodd" />
                                    </svg>
                                </button>
                            )}
                        </div>
                        
                        <img
                            key={imageUrl}
                            src={imageUrl}
                            alt={caption}
                            onLoad={() => setIsImageLoaded(true)}
                            className={cn(
                                "w-full h-full object-cover transition-opacity duration-1000",
                                isImageLoaded ? 'opacity-100' : 'opacity-0'
                            )}
                        />
                    </>
                )}
                {status === 'done' && !imageUrl && <Placeholder />}
            </div>
            <div className="flex-shrink-0 h-20 w-full pt-2">
                <div className="bg-gradient-to-t from-black/80 to-black/0 h-full w-full rounded-b-md flex flex-col items-center justify-center px-4">
                    {playerName ? (
                         <>
                             <p className="font-permanent-marker text-2xl text-white truncate text-center leading-tight">
                                {playerName}
                            </p>
                            <p className="font-roboto text-sm text-neutral-300 uppercase tracking-wider truncate text-center">
                                {caption}
                            </p>
                         </>
                    ) : (
                        <p className="font-permanent-marker text-2xl text-white truncate text-center">
                            {caption}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );

    const cardContainerClasses = "bg-neutral-300 dark:bg-neutral-300 !p-1 flex flex-col items-center justify-start aspect-[9/16] w-72 max-w-full rounded-xl shadow-lg relative bg-gradient-to-br from-neutral-200 to-neutral-400";
    
    return (
        <motion.div
            className={cardContainerClasses}
            whileHover={{ scale: 1.03, rotate: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 15 }}
        >
            {cardInnerContent}
        </motion.div>
    );
};

export default SportsCard;