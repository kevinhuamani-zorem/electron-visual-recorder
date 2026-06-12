import { defineConfig } from 'cypress';
import createBundler from '@bahmutov/cypress-esbuild-preprocessor';
import { addCucumberPreprocessorPlugin } from '@badeball/cypress-cucumber-preprocessor';
import { createEsbuildPlugin } from '@badeball/cypress-cucumber-preprocessor/esbuild';
import * as fs from 'fs';
import * as path from 'path';

const SEP               = ':@:';
const LOCATORS_PATH     = path.join(process.cwd(), 'recorded/locators/recorded.locators');
const LINKED_STEPS_PATH = path.join(process.cwd(), 'recorded/linked_steps.json');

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

function loadLinkedSteps(): Record<string, any[]> {
    try {
        if (!fs.existsSync(LINKED_STEPS_PATH)) return {};
        return JSON.parse(fs.readFileSync(LINKED_STEPS_PATH, 'utf-8'));
    } catch {
        return {};
    }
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
            // Pasar linked steps al contexto del browser via env (disponible como Cypress.env)
            config.env = config.env || {};
            config.env.linkedStepsMap = loadLinkedSteps();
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
