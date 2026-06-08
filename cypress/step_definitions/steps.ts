import { Given, When, Then, Before } from '@badeball/cypress-cucumber-preprocessor';
import { getBy, loadCache, resolve } from '../support/locator';

Before(() => {
    const specName = Cypress.spec.name;
    const featureName = specName.replace('.feature', '');
    cy.task('getLocators', featureName).then((locators: any) => {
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
