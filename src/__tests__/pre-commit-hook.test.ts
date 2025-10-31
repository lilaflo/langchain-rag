import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Git Pre-commit Hook', () => {
  it('should have pre-commit hook file', () => {
    const hookPath = path.join(process.cwd(), '.husky', 'pre-commit');
    const hookExists = fs.existsSync(hookPath);
    expect(hookExists).toBe(true);
  });

  it('should run tests in pre-commit hook', () => {
    const hookPath = path.join(process.cwd(), '.husky', 'pre-commit');
    const hookContent = fs.readFileSync(hookPath, 'utf-8');
    expect(hookContent).toContain('pnpm test');
  });

  it('should have husky prepare script in package.json', () => {
    const packagePath = path.join(process.cwd(), 'package.json');
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'));
    expect(packageJson.scripts.prepare).toBe('husky');
  });

  it('should have husky installed as dev dependency', () => {
    const packagePath = path.join(process.cwd(), 'package.json');
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'));
    expect(packageJson.devDependencies.husky).toBeDefined();
  });
});
