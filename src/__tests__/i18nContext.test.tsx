import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import React from 'react';
import { I18nProvider, useI18n } from '../contexts/i18nContext';

function TestConsumer() {
  const { language, setLanguage, t } = useI18n();
  return (
    <div>
      <span data-testid="language">{language}</span>
      <span data-testid="translated">{t('nav.home')}</span>
      <span data-testid="missing">{t('nonexistent.key')}</span>
      <span data-testid="nested">{t('auth.title')}</span>
      <button data-testid="set-en" onClick={() => setLanguage('en')}>EN</button>
      <button data-testid="set-kk" onClick={() => setLanguage('kk')}>KK</button>
    </div>
  );
}

describe('I18nProvider and useI18n', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('defaults to Russian language', () => {
    render(
      <I18nProvider>
        <TestConsumer />
      </I18nProvider>
    );
    expect(screen.getByTestId('language').textContent).toBe('ru');
  });

  it('translates known keys correctly in default language', () => {
    render(
      <I18nProvider>
        <TestConsumer />
      </I18nProvider>
    );
    expect(screen.getByTestId('translated').textContent).toBe('Главная');
  });

  it('returns the key path for missing translations', () => {
    render(
      <I18nProvider>
        <TestConsumer />
      </I18nProvider>
    );
    expect(screen.getByTestId('missing').textContent).toBe('nonexistent.key');
  });

  it('translates nested keys', () => {
    render(
      <I18nProvider>
        <TestConsumer />
      </I18nProvider>
    );
    expect(screen.getByTestId('nested').textContent).toBe('LingoMagic');
  });

  it('switches language when setLanguage is called', () => {
    render(
      <I18nProvider>
        <TestConsumer />
      </I18nProvider>
    );

    act(() => {
      screen.getByTestId('set-en').click();
    });

    expect(screen.getByTestId('language').textContent).toBe('en');
    expect(screen.getByTestId('translated').textContent).toBe('Home');
  });

  it('persists language choice to localStorage', () => {
    render(
      <I18nProvider>
        <TestConsumer />
      </I18nProvider>
    );

    act(() => {
      screen.getByTestId('set-kk').click();
    });

    expect(localStorage.getItem('language')).toBe('kk');
  });

  it('reads saved language from localStorage', () => {
    localStorage.setItem('language', 'en');

    render(
      <I18nProvider>
        <TestConsumer />
      </I18nProvider>
    );

    expect(screen.getByTestId('language').textContent).toBe('en');
    expect(screen.getByTestId('translated').textContent).toBe('Home');
  });

  it('throws an error when useI18n is used outside provider', () => {
    expect(() => {
      render(<TestConsumer />);
    }).toThrow('useI18n must be used within I18nProvider');
  });
});
