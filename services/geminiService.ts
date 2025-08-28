/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { GoogleGenAI } from "@google/genai";
import type { GenerateContentResponse } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });


// --- Helper Functions ---

/**
 * Creates a primary prompt for generating a sports card image.
 * @param sport The name of the sport (e.g., "Skateboarding").
 * @param playerName The name of the person to feature on the card.
 * @returns The primary prompt string.
 */
function getPrimaryPrompt(sport: string, playerName: string): string {
    const stylisticVariations = [
        'captured with dynamic, dramatic lighting',
        'from a unique, low-angle perspective',
        'in a high-energy, motion-blurred action shot',
        'as a candid, behind-the-scenes moment',
        'with a cinematic, wide-angle lens effect',
    ];
    const randomStyle = stylisticVariations[Math.floor(Math.random() * stylisticVariations.length)];

    const realisticSettingInstruction = `The setting must be a realistic, gritty, and authentic location suitable for the sport (e.g., a real-world concrete skatepark, a rugged mountain trail, a natural massive wave). Avoid any futuristic, fantasy, or sci-fi elements.`;

    if (sport === 'Skateboarding') {
        return `Create a dynamic, professional sports trading card image in a vertical, portrait orientation (9:16 aspect ratio). The person from the photo should be the main subject, depicted as a skateboarder mid-trick, ${randomStyle}. The setting must be a realistic, gritty, urban skatepark with concrete bowls and ramps, or a well-known street skate spot. Avoid futuristic or sci-fi settings. The person should be wearing appropriate skate gear. The scene should feel authentic. The image style should be hyper-realistic, suitable for a modern sports card. The card should feature the athlete's name "${playerName}" in a stylish, modern font. The person's face must be clearly visible and naturally integrated.`;
    }
    return `Create a dynamic, professional sports trading card image in a vertical, portrait orientation (9:16 aspect ratio). The person from the photo should be the main subject, depicted as an athlete performing the sport of ${sport}, ${randomStyle}. They should be wearing appropriate gear for the sport. ${realisticSettingInstruction} The image style should be hyper-realistic and high-action, suitable for a modern sports card. The card should feature the athlete's name "${playerName}" in a stylish, modern font. The person's face must be clearly visible and naturally integrated.`;
}

/**
 * Creates a fallback prompt to use when the primary one is blocked.
 * @param sport The name of the sport (e.g., "Skateboarding").
 * @param playerName The name of the person to feature on the card.
 * @returns The fallback prompt string.
 */
function getFallbackPrompt(sport: string, playerName: string): string {
    const realisticSettingInstruction = `The setting should be a real-world location appropriate for the sport.`;
     if (sport === 'Skateboarding') {
        return `Create a sports photograph of the person in this image skateboarding in a real-world concrete skatepark. The image must be in a vertical, 9:16 portrait orientation. They should be in an action pose with the right equipment. The image should be a clear, realistic photograph. The name "${playerName}" should appear on the image as if it were a sports card.`;
    }
    return `Create a sports photograph of the person in this image doing ${sport}. The image must be in a vertical, 9:16 portrait orientation. They should be in an action pose with the right equipment. ${realisticSettingInstruction} The image should be a clear, realistic photograph. The name "${playerName}" should appear on the image as if it were a sports card.`;
}


/**
 * Processes the Gemini API response, extracting the image or throwing an error if none is found.
 * @param response The response from the generateContent call.
 * @returns A data URL string for the generated image.
 */
function processGeminiResponse(response: GenerateContentResponse): string {
    const imagePartFromResponse = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);

    if (imagePartFromResponse?.inlineData) {
        const { mimeType, data } = imagePartFromResponse.inlineData;
        return `data:${mimeType};base64,${data}`;
    }

    const textResponse = response.text;
    console.error("API did not return an image. Response:", textResponse);
    throw new Error(`The AI model responded with text instead of an image: "${textResponse || 'No text response received.'}"`);
}

/**
 * A wrapper for the Gemini API call that includes a retry mechanism for internal server errors.
 * @param imagePart The image part of the request payload.
 * @param textPart The text part of the request payload.
 * @returns The GenerateContentResponse from the API.
 */
async function callGeminiWithRetry(imagePart: object, textPart: object): Promise<GenerateContentResponse> {
    const maxRetries = 3;
    const initialDelay = 1000;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await ai.models.generateContent({
                model: 'gemini-2.5-flash-image-preview',
                contents: { parts: [imagePart, textPart] },
            });
        } catch (error) {
            console.error(`Error calling Gemini API (Attempt ${attempt}/${maxRetries}):`, error);
            const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
            const isInternalError = errorMessage.includes('"code":500') || errorMessage.includes('INTERNAL');

            if (isInternalError && attempt < maxRetries) {
                const delay = initialDelay * Math.pow(2, attempt - 1);
                console.log(`Internal error detected. Retrying in ${delay}ms...`);
                await new Promise(resolve => setTimeout(resolve, delay));
                continue;
            }
            throw error; // Re-throw if not a retriable error or if max retries are reached.
        }
    }
    // This should be unreachable due to the loop and throw logic above.
    throw new Error("Gemini API call failed after all retries.");
}


/**
 * Generates a sports-themed image from a source image and a sport name.
 * It includes a fallback mechanism for prompts that might be blocked.
 * @param imageDataUrl A data URL string of the source image (e.g., 'data:image/png;base64,...').
 * @param sport The name of the sport to generate an image for.
 * @param playerName The name of the player to feature on the card.
 * @returns A promise that resolves to a base64-encoded image data URL of the generated image.
 */
export async function generateSportsImage(imageDataUrl: string, sport: string, playerName: string): Promise<string> {
  const match = imageDataUrl.match(/^data:(image\/\w+);base64,(.*)$/);
  if (!match) {
    throw new Error("Invalid image data URL format. Expected 'data:image/...;base64,...'");
  }
  const [, mimeType, base64Data] = match;

    const imagePart = {
        inlineData: { mimeType, data: base64Data },
    };

    // --- First attempt with the original prompt ---
    try {
        console.log(`Attempting generation with primary prompt for ${sport}...`);
        const textPart = { text: getPrimaryPrompt(sport, playerName) };
        const response = await callGeminiWithRetry(imagePart, textPart);
        return processGeminiResponse(response);
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
        const isNoImageError = errorMessage.includes("The AI model responded with text instead of an image");

        if (isNoImageError) {
            console.warn("Primary prompt was likely blocked. Trying a fallback prompt.");
            
            // --- Second attempt with the fallback prompt ---
            try {
                const fallbackPrompt = getFallbackPrompt(sport, playerName);
                console.log(`Attempting generation with fallback prompt for ${sport}...`);
                const fallbackTextPart = { text: fallbackPrompt };
                const fallbackResponse = await callGeminiWithRetry(imagePart, fallbackTextPart);
                return processGeminiResponse(fallbackResponse);
            } catch (fallbackError) {
                console.error("Fallback prompt also failed.", fallbackError);
                const finalErrorMessage = fallbackError instanceof Error ? fallbackError.message : String(fallbackError);
                throw new Error(`The AI model failed with both primary and fallback prompts. Last error: ${finalErrorMessage}`);
            }
        } else {
            // This is for other errors, like a final internal server error after retries.
            console.error("An unrecoverable error occurred during image generation.", error);
            throw new Error(`The AI model failed to generate an image. Details: ${errorMessage}`);
        }
    }
}