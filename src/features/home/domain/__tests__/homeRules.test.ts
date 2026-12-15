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
  it('shows Total Paid in Rs.', () => {
    expect(balanceBreakdown({ approved: 25560, withdrawn: 10000, pending: 0 })).toBe(
      'Total Paid: Rs. 10,000',
    );
  });

  it('names a held request when one is waiting', () => {
    expect(balanceBreakdown({ approved: 25560, withdrawn: 10000, pending: 5000 })).toBe(
      'Total Paid: Rs. 10,000 · Held: Rs. 5,000',
    );
  });
});
