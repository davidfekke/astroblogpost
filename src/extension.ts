/// <reference types="node" />
// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import * as fs from 'node:fs';
import path from 'node:path';
import { toKebabCase } from '@std/text';
import OpenAI from "openai";
import { createImageFile } from './openai-image.js';

let statusBarItem: vscode.StatusBarItem;
let blogfolder = 'src/content/blog';

const imagePrompt = `
  To generate a creative header image using Image Generation based on your blog post's headline and body text, we can design a flexible prompt that incorporates key elements of your blog. Here's how you can structure your prompt, making it adaptable to any blog post by substituting your specific headlines and text:
  
  ### OpenAI Image GenerationPrompt Template
  
  **Title of the Blog Post**: {headline}
  
  **Preferred Color Scheme and Art Style**: Bright and vibrant colors to emphasize growth and sustainability; a blend of digital art and abstract styles for a modern yet organic feel.
  
  **Mood or Atmosphere of the Image**: Inspiring and uplifting, showcasing harmony between urban life and a science fiction like future.
  
  Make sure to not include the Title of the Blog Post in the image. The image should be a visual representation of the blog post's content and theme.
`;

function createDate(): string {
  return new Date().toISOString().split('T')[0];
}

function createFrontMatter(title: string, image: string): string {
  return `---
title: "${title}"
tags: ["Node.js"]
description: "${title}"
category:
date: ${createDate()}
cover_image: "./${image}"
---

`;
}

function createMarkdownFile(mdp: string, frontmatter: string): void {
	if (!fs.existsSync(mdp)) {
		fs.writeFileSync(mdp, frontmatter);
	} else {
		vscode.window.showErrorMessage(`This file ${mdp} already exists.`);
	}
}

async function createMarkdownFolder(input: string) {
	statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
	statusBarItem.text = "Generating Blog Post...";
	statusBarItem.show();
	let folderPaths = vscode.workspace.workspaceFolders;
	if (!folderPaths) {
		vscode.window.showErrorMessage('No workspace folder is open.');
		return;
	}
	const allWorkspaceolders = folderPaths.map(folder => {
		return folder.uri.path;
	});

	if (allWorkspaceolders.length > 0) {
		const myConfig = vscode.workspace.getConfiguration('astroblogpost');
		const subfolder = myConfig.get<string>('blogSourcePath') || blogfolder;
		const openAIAPIKey = myConfig.get<string>('OpenAIAPIKey') || process.env.OPENAI_API_KEY;
		const currDate = createDate();
		const title = input || 'Your Title Here';
		const folderPath = path.join(allWorkspaceolders[0], subfolder, currDate);
		console.log(folderPath);
		let markdownFilename = 'index.md';
		let coverImage = 'unnamed.png';
		await fs.promises.mkdir(folderPath, { recursive: true });
	
		const openai = new OpenAI({ apiKey: openAIAPIKey });
		const prompt = imagePrompt.replace('{headline}', title);
		const image = await openai.images.generate({
			model: 'chatgpt-image-latest',
			prompt,
			n: 1,
			size: '1536x1024',
		});
		const generatedImage = image.data?.[0];
		if (!generatedImage?.url && !generatedImage?.b64_json) {
			throw new Error('OpenAI did not return image data.');
		}

		if (title !== 'Your Title Here') {
			markdownFilename = toKebabCase(title) + '.md';
		}
		coverImage = `${toKebabCase(title)}.png`;

		const frontmatter = createFrontMatter(title, coverImage);
		const markdownPath = path.join(folderPath, markdownFilename);
		createMarkdownFile(markdownPath, frontmatter);
		await createImageFile(folderPath, coverImage, generatedImage);
		statusBarItem.hide();
		vscode.window.showInformationMessage(`Created a COOL post astroblogpost at ${markdownFilename} in ${subfolder}`);
	} else {
		vscode.window.showErrorMessage('Must have a workspace folder selected');	
	}
}

function startInputProcess() {
	vscode.window.showInputBox({
		value: '',
		placeHolder: 'Enter Your Title Here'
	}).then(async (result: string | undefined) => {
		try {
			await createMarkdownFolder(result || 'Your Title Here');
		} catch (err) {
			console.error(err);
			const message = err instanceof Error ? err.message : String(err);
			vscode.window.showErrorMessage(`Unable to create blog post: ${message}`);
			statusBarItem?.hide();
		}
	});
}

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Congratulations, your extension "astroblogpost" is now active!');

	// The command has been defined in the package.json file
	// Now provide the implementation of the command with registerCommand
	// The commandId parameter must match the command field in package.json
	const disposable = vscode.commands.registerCommand('astroblogpost.createMarkdownPost', () => {
		startInputProcess();
	});

	context.subscriptions.push(disposable);
}

// This method is called when your extension is deactivated
export function deactivate() {}
