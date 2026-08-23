import * as assert from 'assert';
import * as fs from 'node:fs';
import * as os from 'node:os';
import path from 'node:path';
import OpenAI from 'openai';
import { createImageFile } from '../openai-image.js';

// You can import and use all API from the 'vscode' module
// as well as import your extension to test it
import * as vscode from 'vscode';
// import * as myExtension from '../../extension';

suite('Extension Test Suite', () => {
	vscode.window.showInformationMessage('Start all tests.');

	test('Sample test', () => {
		assert.strictEqual(-1, [1, 2, 3].indexOf(5));
		assert.strictEqual(-1, [1, 2, 3].indexOf(0));
	});

	test('writes base64 image data returned by OpenAI', async () => {
		const folderPath = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'astroblogpost-'));
		const imageData = Buffer.from('test image data');

		try {
			await createImageFile(folderPath, 'cover.png', {
				b64_json: imageData.toString('base64'),
			});

			assert.deepStrictEqual(await fs.promises.readFile(path.join(folderPath, 'cover.png')), imageData);
		} finally {
			await fs.promises.rm(folderPath, { recursive: true, force: true });
		}
	});

	test('generates and writes an image with OpenAI', async function () {
		this.timeout(120_000);

		if (process.env.RUN_OPENAI_INTEGRATION_TEST !== '1') {
			this.skip();
			return;
		}

		const apiKey = process.env.OPENAI_API_KEY;
		if (!apiKey) {
			throw new Error('OPENAI_API_KEY must be set to run the OpenAI integration test.');
		}

		const folderPath = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'astroblogpost-'));
		try {
			const response = await new OpenAI({ apiKey }).images.generate({
				model: 'chatgpt-image-latest',
				prompt: 'A simple blue circle on a white background',
				n: 1,
				size: '1024x1024',
			});
			const image = response.data?.[0];
			assert.ok(image?.b64_json, 'OpenAI did not return base64 image data');

			await createImageFile(folderPath, 'cover.png', image);
			assert.ok((await fs.promises.stat(path.join(folderPath, 'cover.png'))).size > 0);
		} finally {
			await fs.promises.rm(folderPath, { recursive: true, force: true });
		}
	});
});
