import { defineConfig } from 'cypress';
import createBundler from '@bahmutov/cypress-esbuild-preprocessor';
import { addCucumberPreprocessorPlugin } from '@badeball/cypress-cucumber-preprocessor';
import { createEsbuildPlugin } from '@badeball/cypress-cucumber-preprocessor/esbuild';
import * as fs from 'fs';
import * as path from 'path';

const SEP           = ':@:';
const LOCATORS_PATH = path.join(process.cwd(), 'recorded/locators/recorded.locators');

function loadLocators(): Record<string, string> {
    const map: Record<string, string> = {};
    if (!fs.existsSync(LOCATORS_PATH)) return map;
    fs.readFileSync(LOCATORS_PATH, 'utf-8').split('\n').forEach(line => {
        if (line.startsWith('#') || !line.trim()) return;
        const [k, ...v] = line.split(SEP);
        if (k && v.length) map[k.trim()] = v.join(SEP).trim();
    });
    return map;
}

export default defineConfig({
    e2e: {
        specPattern:            'recorded/features/**/*.feature',
        supportFile:            'cypress/support/e2e.ts',
        screenshotsFolder:      'recorded/reports/screenshots',
        videosFolder:           'recorded/reports/videos',
        video:                  true,
        screenshotOnRunFailure: true,
        defaultCommandTimeout:  15000,
        pageLoadTimeout:        30000,
        async setupNodeEvents(on, config) {
            await addCucumberPreprocessorPlugin(on, config);
            on('file:preprocessor', createBundler({
                plugins: [createEsbuildPlugin(config)]
            }));
            // Task para leer locators desde Node.js
            on('task', {
                getLocators() {
                    return loadLocators();
                }
            });
            return config;
        }
    }
});
