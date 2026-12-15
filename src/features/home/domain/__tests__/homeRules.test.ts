import { balanceBreakdown, greetingFor } from '../homeRules';

describe('greetingFor', () => {
  it.each([
    [6, 'Good morning,'],
    [11, 'Good morning,'],
    [12, 'Good afternoon,'],
    [16, 'Good afternoon,'],
    [17, 'Good evening,'],
    [23, 'Good evening,'],
  ])('at %i:00 says %s', (hour, greeting) => {
    expect(greetingFor(hour)).toBe(greeting);
  });
});

describe('balanceBreakdown', () => {
  it('shows approved and withdrawn in Rs.', () => {
    expect(balanceBreakdown({ approved: 25560, withdrawn: 10000, pending: 0 })).toBe(
      'Approved Rs. 25,560 · Withdrawn Rs. 10,000',
    );
  });

  it('shows pending allowance separately without labelling it Approved', () => {
    expect(
      balanceBreakdown({ approved: 0, withdrawn: 0, allowancePending: 2000, pending: 0 }),
    ).toBe('Pending allowance Rs. 2,000 · Withdrawn Rs. 0');
  });

  it('names a held request so the numbers add up', () => {
    expect(balanceBreakdown({ approved: 25560, withdrawn: 10000, pending: 5000 })).toBe(
      'Approved Rs. 25,560 · Withdrawn Rs. 10,000 · Held Rs. 5,000',
    );
  });
});
