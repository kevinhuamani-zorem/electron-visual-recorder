import * as fs from 'fs';
import * as path from 'path';

const SEP = ':@:';

export class LocatorManager {
    private locators: Map<string, string> = new Map();

    constructor(private filePath: string) {
        this.load();
    }

    private load(): void {
        if (!fs.existsSync(this.filePath)) return;
        const lines = fs.readFileSync(this.filePath, 'utf-8').split('\n');
        for (const line of lines) {
            if (line.startsWith('#') || !line.trim()) continue;
            const [key, ...rest] = line.split(SEP);
            if (key && rest.length) {
                this.locators.set(key.trim(), rest.join(SEP).trim());
            }
        }
        console.log(`[LocatorManager] Cargados ${this.locators.size} locators`);
    }

    private save(): void {
        if (this.filePath === 'in-memory') return;
        const dir = path.dirname(this.filePath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        const lines = [
            '# Archivo generado por Electron Visual Recorder',
            '# formato: nombre_variable:@:selector',
            '',
            ...Array.from(this.locators.entries()).map(([k, v]) => `${k}${SEP}${v}`)
        ];
        fs.writeFileSync(this.filePath, lines.join('\n'), 'utf-8');
    }

    add(name: string, selector: string): void {
        // Sanitize: remove newlines that would break the line-based file format
        const cleanSelector = selector.replace(/[\r\n]+/g, ' ').trim();
        this.locators.set(name, cleanSelector);
        this.save();
        if (this.filePath !== 'in-memory') {
            console.log(`[LocatorManager] Guardado: ${name}${SEP}${selector}`);
        }
    }

    clear(): void {
        this.locators.clear();
        console.log('[LocatorManager] Localizadores limpiados en memoria.');
    }

    resolve(variable: string): string {
        const key = variable.replace(/[{}]/g, '');
        return this.locators.get(key) || variable;
    }

    exists(name: string): boolean {
        return this.locators.has(name);
    }

    getAll(): Record<string, string> {
        return Object.fromEntries(this.locators);
    }

    getFilePath(): string {
        return this.filePath;
    }
}
