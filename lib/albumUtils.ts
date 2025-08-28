/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
// Helper function to load an image and return it as an HTMLImageElement
function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        // Setting crossOrigin is good practice for canvas operations, even with data URLs
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(new Error(`Failed to load image: ${src.substring(0, 50)}...`));
        img.src = src;
    });
}

/**
 * Creates a single "card sheet" image from a collection of sports card images.
 * @param imageData A record mapping sport strings to their image data URLs.
 * @param playerName The name to display on the cards.
 * @returns A promise that resolves to a data URL of the generated sheet (JPEG format).
 */
export async function createCardSheet(imageData: Record<string, string>, playerName: string): Promise<string> {
    const canvas = document.createElement('canvas');
    // High-resolution canvas for good quality (A4-like ratio)
    const canvasWidth = 2480;
    const canvasHeight = 3508;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error('Could not get 2D canvas context');
    }

    // 1. Draw the background
    ctx.fillStyle = '#1a1a1a'; // A dark, modern background
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // 2. Draw the title
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';

    ctx.font = `bold 100px 'Permanent Marker', cursive`;
    ctx.fillText(`X-treme ${playerName}`, canvasWidth / 2, 140);

    ctx.font = `40px 'Roboto', sans-serif`;
    ctx.fillStyle = '#aaa';
    ctx.fillText('Generated on Google AI Studio', canvasWidth / 2, 200);

    // 3. Load all the card images concurrently
    const sports = Object.keys(imageData);
    const loadedImages = await Promise.all(
        Object.values(imageData).map(url => loadImage(url))
    );

    const imagesWithSports = sports.map((sport, index) => ({
        sport,
        img: loadedImages[index],
    }));

    // 4. Define grid layout and draw each card
    const grid = { cols: 2, rows: 5, padding: 80 };
    const contentTopMargin = 280; // Space for the header
    const contentHeight = canvasHeight - contentTopMargin;
    const cellWidth = (canvasWidth - grid.padding * (grid.cols + 1)) / grid.cols;
    const cellHeight = (contentHeight - grid.padding * (grid.rows + 1)) / grid.rows;

    const cardAspectRatio = 7 / 5; // height is 1.4 times width for a sports card
    const maxCardWidth = cellWidth * 0.95;
    const maxCardHeight = cellHeight * 0.95;

    let cardWidth = maxCardWidth;
    let cardHeight = cardWidth * cardAspectRatio;

    if (cardHeight > maxCardHeight) {
        cardHeight = maxCardHeight;
        cardWidth = cardHeight / cardAspectRatio;
    }
    
    const imageContainerHeight = cardHeight * 0.82; // Image takes up top 82% of card
    const imageContainerWidth = cardWidth * 0.9; // with some horizontal padding

    imagesWithSports.forEach(({ sport, img }, index) => {
        const row = Math.floor(index / grid.cols);
        const col = index % grid.cols;

        const x = grid.padding * (col + 1) + cellWidth * col + (cellWidth - cardWidth) / 2;
        const y = contentTopMargin + grid.padding * (row + 1) + cellHeight * row + (cellHeight - cardHeight) / 2;
        
        ctx.save();
        
        ctx.translate(x + cardWidth / 2, y + cardHeight / 2);
        
        const rotation = (Math.random() - 0.5) * 0.08; // Radians (approx. +/- 2.3 degrees)
        ctx.rotate(rotation);
        
        // Draw a soft shadow
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 45;
        ctx.shadowOffsetX = 10;
        ctx.shadowOffsetY = 15;
        
        // Draw the outer card border (e.g., silver)
        ctx.fillStyle = '#ccc';
        ctx.fillRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight);
        
        // Draw the inner card background
        ctx.fillStyle = '#333';
        const innerPadding = 15;
        ctx.fillRect(
            -cardWidth / 2 + innerPadding, 
            -cardHeight / 2 + innerPadding, 
            cardWidth - innerPadding * 2, 
            cardHeight - innerPadding * 2
        );

        ctx.shadowColor = 'transparent';
        
        // Calculate image dimensions to fit while maintaining aspect ratio
        const aspectRatio = img.naturalWidth / img.naturalHeight;
        let drawWidth = imageContainerWidth;
        let drawHeight = drawWidth / aspectRatio;

        if (drawHeight > imageContainerHeight) {
            drawHeight = imageContainerHeight;
            drawWidth = drawHeight * aspectRatio;
        }

        const imgX = -drawWidth / 2;
        const imgY = -cardHeight / 2 + innerPadding + (imageContainerHeight - drawHeight) / 2;
        
        ctx.drawImage(img, imgX, imgY, drawWidth, drawHeight);
        
        // Draw the caption banner
        const bannerHeight = cardHeight - imageContainerHeight - innerPadding * 2;
        const bannerY = cardHeight / 2 - innerPadding - bannerHeight;
        ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
        ctx.fillRect(-cardWidth / 2 + innerPadding, bannerY, cardWidth - innerPadding * 2, bannerHeight);

        // Draw the caption text
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Draw Player Name
        ctx.font = `55px 'Permanent Marker', cursive`;
        ctx.fillText(playerName, 0, bannerY + bannerHeight * 0.38);
        
        // Draw Sport
        ctx.font = `30px 'Roboto', sans-serif`;
        ctx.fillStyle = '#ccc';
        ctx.fillText(sport.toUpperCase(), 0, bannerY + bannerHeight * 0.75);
        
        ctx.restore();
    });

    // Convert canvas to a high-quality JPEG and return the data URL
    return canvas.toDataURL('image/jpeg', 0.9);
}