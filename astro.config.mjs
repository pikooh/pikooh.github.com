// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
    site: 'https://pikooh.github.io',
    integrations: [react()],
    // Downloaded at build time and self-hosted. Only loaded on pages that use <Font />.
    fonts: [
        {
            // Newspaper masthead (/dnd-newspaper-generator)
            provider: fontProviders.google(),
            name: 'UnifrakturMaguntia',
            cssVariable: '--font-blackletter',
            weights: [400],
            styles: ['normal'],
            fallbacks: ['serif'],
        },
        {
            // Newspaper headlines (/dnd-newspaper-generator)
            provider: fontProviders.google(),
            name: 'Playfair Display',
            cssVariable: '--font-headline',
            weights: ['400 900'],
            styles: ['normal', 'italic'],
            fallbacks: ['Georgia', 'serif'],
        },
        {
            // Newspaper body text (/dnd-newspaper-generator)
            provider: fontProviders.google(),
            name: 'Old Standard TT',
            cssVariable: '--font-body',
            weights: [400, 700],
            styles: ['normal', 'italic'],
            fallbacks: ['Georgia', 'serif'],
        },
        {
            // Editor headings and labels (/dnd-newspaper-generator)
            provider: fontProviders.google(),
            name: 'Cinzel',
            cssVariable: '--font-ui-display',
            weights: ['400 700'],
            styles: ['normal'],
            fallbacks: ['Georgia', 'serif'],
        },
        {
            // Editor controls (/dnd-newspaper-generator)
            provider: fontProviders.google(),
            name: 'Alegreya Sans',
            cssVariable: '--font-ui',
            weights: [400, 500, 700],
            styles: ['normal', 'italic'],
            fallbacks: ['system-ui', 'sans-serif'],
        },
        // Elven style (styles/themes/elven.css)
        {
            provider: fontProviders.google(),
            name: 'Cinzel Decorative',
            cssVariable: '--font-elven-masthead',
            weights: [700],
            styles: ['normal'],
            fallbacks: ['serif'],
        },
        {
            provider: fontProviders.google(),
            name: 'Cormorant Garamond',
            cssVariable: '--font-elven',
            weights: ['400 700'],
            styles: ['normal', 'italic'],
            fallbacks: ['Georgia', 'serif'],
        },
        // Rough style (styles/themes/rough.css)
        {
            provider: fontProviders.google(),
            name: 'Metal Mania',
            cssVariable: '--font-rough-masthead',
            weights: [400],
            styles: ['normal'],
            fallbacks: ['serif'],
        },
        {
            provider: fontProviders.google(),
            name: 'Germania One',
            cssVariable: '--font-rough-head',
            weights: [400],
            styles: ['normal'],
            fallbacks: ['Impact', 'serif'],
        },
        {
            provider: fontProviders.google(),
            name: 'IM Fell English',
            cssVariable: '--font-rough-body',
            weights: [400],
            styles: ['normal', 'italic'],
            fallbacks: ['Georgia', 'serif'],
        },
    ],
});
