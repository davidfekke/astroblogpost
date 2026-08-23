import * as fs from 'node:fs';
import path from 'node:path';

export interface OpenAIImage {
	b64_json?: string;
	url?: string;
}

export async function createImageFile(folderPath: string, coverImage: string, image: OpenAIImage): Promise<void> {
	const imagePath = path.join(folderPath, coverImage);
	if (image.b64_json) {
		await fs.promises.writeFile(imagePath, Buffer.from(image.b64_json, 'base64'));
		return;
	}

	if (!image.url) {
		throw new Error('OpenAI did not return image data.');
	}

	const response = await fetch(image.url);
	if (!response.ok) {
		throw new Error(`Unable to download the generated image: ${response.status} ${response.statusText}`);
	}
	await fs.promises.writeFile(imagePath, Buffer.from(await response.arrayBuffer()));
}
