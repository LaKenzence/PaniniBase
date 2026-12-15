import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { OnboardingTour, ONBOARDING_KEY, TOUR_STEPS } from '../components/OnboardingTour';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('OnboardingTour', () => {
  it('se montre une seule fois et mémorise la fin', () => {
    render(<OnboardingTour />);
    expect(screen.getByRole('dialog', { name: 'Visite guidée' })).toBeTruthy();
    for (let i = 0; i < TOUR_STEPS.length - 1; i++) fireEvent.click(screen.getByText('Suivant →'));
    expect(screen.getByText(TOUR_STEPS[TOUR_STEPS.length - 1].title)).toBeTruthy();
    fireEvent.click(screen.getByText('Commencer'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(localStorage.getItem(ONBOARDING_KEY)).toBe('1');
    cleanup();
    render(<OnboardingTour />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('« Passer » ferme la visite', () => {
    render(<OnboardingTour />);
    fireEvent.click(screen.getByText('Passer'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(localStorage.getItem(ONBOARDING_KEY)).toBe('1');
  });
});
