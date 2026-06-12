// Cache de locators cargada via cy.task (Node.js side)
let cache: Record<string, string> | null = null;

export function loadCache(locators: Record<string, string>) {
    cache = locators;
}

export function resolve(input: string): string {
    if (!input.startsWith('{')) return input;
    const key = input.slice(1, -1);
    if (!cache) throw new Error('Locators no cargados — llama loadLocators() en Before');
    const val = cache[key];
    if (!val) throw new Error(`Locator no encontrado: ${key}`);
    return val;
}

export function getBy(selector: string): Cypress.Chainable {
    const sel = resolve(selector);
    if (sel.startsWith('//') || sel.startsWith('(')) {
        return cy.xpath(sel);
    }
    return cy.get(sel);
}
