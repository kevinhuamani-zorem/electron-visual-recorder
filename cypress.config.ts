import { defineConfig } from 'cypress';
import createBundler from '@bahmutov/cypress-esbuild-preprocessor';
import { addCucumberPreprocessorPlugin } from '@badeball/cypress-cucumber-preprocessor';
import { createEsbuildPlugin } from '@badeball/cypress-cucumber-preprocessor/esbuild';
import * as fs from 'fs';
import * as path from 'path';

const SEP           = ':@:';
function loadLocators(featureName?: string): Record<string, string> {
    const filename = featureName ? `${featureName}.locators` : 'recorded.locators';
    const locatorsPath = path.join(process.cwd(), 'recorded/locators', filename);
    const map: Record<string, string> = {};
    if (!fs.existsSync(locatorsPath)) return map;
    fs.readFileSync(locatorsPath, 'utf-8').split('\n').forEach(line => {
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
                getLocators(featureName?: string) {
                    return loadLocators(featureName);
                }
            });
            return config;
        }
    }
});
