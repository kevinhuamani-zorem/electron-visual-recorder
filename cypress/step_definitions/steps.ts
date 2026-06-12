import { Given, When, Then, Before } from '@badeball/cypress-cucumber-preprocessor';
import { getBy, loadCache, resolve } from '../support/locator';

Before(() => {
    cy.task('getLocators').then((locators: any) => {
        loadCache(locators);
    });
});

Given('el usuario navega a {string}', (url: string) => {
    cy.visit(url);
});

When('el usuario hace click en {string}', (locator: string) => {
    getBy(locator).should('be.visible').click();
});

When('el usuario escribe {string} en {string}', (texto: string, locator: string) => {
    getBy(locator).should('be.visible').clear().type(texto);
});

When('el usuario limpia el campo {string}', (locator: string) => {
    getBy(locator).clear();
});

When('el usuario selecciona {string} en {string}', (valor: string, locator: string) => {
    getBy(locator).select(valor);
});

When('el usuario hace scroll hacia abajo', () => {
    cy.scrollTo('bottom');
});

When('el usuario hace scroll hacia arriba', () => {
    cy.scrollTo('top');
});

When('el usuario espera {string} segundos', (seg: string) => {
    cy.wait(parseFloat(seg) * 1000);
});

When('el usuario toma una captura {string}', (nombre: string) => {
    cy.screenshot(nombre);
});

Then('el usuario verifica el texto {string} en {string}', (texto: string, locator: string) => {
    getBy(locator).should('contain.text', texto);
});

Then('el elemento {string} es visible', (locator: string) => {
    getBy(locator).should('be.visible');
});

Then('el elemento {string} no es visible', (locator: string) => {
    getBy(locator).should('not.exist');
});

// ─── LINKED STEPS: carga dinámica desde Cypress.env (poblado por cypress.config.ts) ───
// Los linked steps omiten NAVEGAR: la navegación debe ser un step imperativo
// explícito en el feature. Así los steps enlazados pueden usarse en cualquier
// punto del escenario sin resetear el estado del browser.
function executeLinkedStep(step: any) {
    if (step.action === 'NAVEGAR') return;
    const locator = step.variableName ? `{${step.variableName}}` : (step.selector || '');
    switch (step.action) {
        case 'CLICK':
            getBy(locator).should('be.visible').click();
            break;
        case 'ESCRIBIR':
            getBy(locator).should('be.visible').clear().type(step.value);
            break;
        case 'LIMPIAR':
            getBy(locator).clear();
            break;
        case 'SELECCIONAR':
            getBy(locator).select(step.value);
            break;
        case 'ESPERAR':
            cy.wait(parseFloat(step.value) * 1000);
            break;
        case 'SCREENSHOT':
            cy.screenshot(step.value || 'screenshot');
            break;
        case 'VERIFICAR_TEXTO':
            getBy(locator).should('contain.text', step.value);
            break;
        case 'VERIFICAR_EXISTE':
            getBy(locator).should('be.visible');
            break;
        case 'VERIFICAR_NO_EXISTE':
            getBy(locator).should('not.exist');
            break;
    }
}

const linkedStepsMap: Record<string, any[]> = Cypress.env('linkedStepsMap') || {};

Object.entries(linkedStepsMap).forEach(([stepText, steps]) => {
    Given(stepText, () => {
        steps.forEach(executeLinkedStep);
    });
});
