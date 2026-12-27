// Invented company, suppliers and amounts. The app keeps the same day, so every visit tells the same story.
export const TODAY = new Date(2026, 5, 11), COMPANY = 'Sparrow Cycles', BANK = 5820000, FLOOR = 1500000;
const d = (day, month = 6) => new Date(2026, month - 1, day);
/** Money that is not an invoice: what dealers pay in, and wages. */
export const FLOW = [[d(16), 950000, 'Dealers pay in'], [d(24), 1420000, 'Dealers pay in'], [d(30), -2140000, 'Wages'], [d(2, 7), 680000, 'Dealers pay in']];
export const REASONS = { count: 'Numbers don’t match', paper: 'Paper is missing', risk: 'Looks risky', yes: 'Waiting for a yes' };

/** The way of an invoice through the company. `stop` is the step where the trouble began. */
export const STEPS = ['Order', 'Delivery', 'Invoice', 'Approval', 'Payment'];
const held = [
  { id: 'TR-2291', stop: 1, from: 'Tarang Rims', due: d(12), since: d(2), reason: 'count', waits: 'Supplier', lines: [['Rim 700C, silver', 200, 1690], ['Freight', 1, 4200]], mark: 0, short: '8 rims short',
    urgent: 'No payment, no rims. The line stops on Monday.',
    whys: [
      ['Why is it on hold?', 'Billed for 200. We received 192.', { is: 'compare', head: 'Rim 700C', rows: [['Ordered', '200'], ['Received', '192', 1], ['Billed', '200']] }],
      ['Why only 192?', '8 came bent and went straight back.', { is: 'dots', n: 200, bad: 8, foot: 'Receiving slip GR-1187, 2 June' }],
      ['Why is that still open?', 'Tarang owes us a credit note. No answer for six days.', { is: 'wait', steps: [['2 June', 'Put on hold'], ['5 June', 'Credit note asked for'], ['8 June', 'Reminder sent'], ['Today', 'No answer', 1]] }]],
    fix: { say: 'Pay for the 192 we kept.', button: 'Release ₹3,28,680', keep: 13520, keepFor: '8 bent rims' } },
  { id: 'NL-55120', stop: 0, from: 'Northlight Power', due: d(11), since: d(7), reason: 'paper', waits: 'Finance', lines: [['Electricity, May', 1, 187450]], mark: 0, short: 'No order to match',
    urgent: 'Due today. ₹3,749 late fee from tomorrow.',
    whys: [
      ['Why is it on hold?', 'There is no order to match it to.', { is: 'match', docs: [['Order', 0], ['Meter reading', 1], ['Invoice', 1]] }],
      ['Why is there no order?', 'Nobody orders electricity. The rule stops it anyway.', { is: 'rule', when: 'A bill has no order', then: 'Put it on hold' }],
      ['Why does it keep happening?', 'Every month since January, and nobody changed the rule.', { is: 'repeat', unit: 'days on hold', bars: [['Jan', 3], ['Feb', 5], ['Mar', 4], ['Apr', 6], ['May', 5], ['June', 4, 1]] }]],
    fix: { say: 'Release it, and let power bills through from now on.', button: 'Release and fix the rule' } },
  { id: 'NB-7702', stop: 2, from: 'Nilgiri Bearings', due: d(12), since: d(31, 5), reason: 'paper', waits: 'Supplier', lines: [['Hub bearing 6001', 2400, 130]], mark: -1, short: 'Wrong tax number',
    urgent: 'Small supplier. The 45-day limit ends tomorrow.',
    whys: [
      ['Why is it on hold?', 'The tax number is not the one we have for them.', { is: 'chars', rows: [['On the invoice', '27NB1243Z', [6, 7]], ['On record', '27NB1234Z', [6, 7]]] }],
      ['Why is it different?', 'Two digits are swapped. It’s a typing mistake.', { is: 'twins', a: ['May', '…1234…', 'Paid'], b: ['June', '…1243…', 'On hold'], same: 'Same address, same bank account' }],
      ['Why does that stop ₹3.12 lakh?', 'Until it’s right, we can’t claim ₹47,593 of tax back.', { is: 'split', parts: [['Goods', 264407], ['Tax to claim', 47593, 1]] }]],
    fix: { say: 'Pay on time. Ask for a corrected copy.', button: 'Release ₹3,12,000' } },
  { id: 'KR-0874', stop: 0, from: 'Kaveri Rubber', due: d(16), since: d(5), reason: 'count', waits: 'Purchasing', lines: [['Tyre 28 inch', 600, 438]], mark: 0, short: '₹26 too much per tyre',
    whys: [
      ['Why is it on hold?', 'Billed at ₹438 a tyre. We agreed on ₹412.', { is: 'compare', head: 'Tyre 28 inch', rows: [['Agreed', '₹412'], ['Billed', '₹438', 1]] }],
      ['Why ₹438?', 'Their price went up on 1 June. We ordered on 28 May.', { is: 'step', from: 412, to: 438, at: '1 June', ours: '28 May' }],
      ['Why is that still open?', 'The order never said how long the old price holds.', { is: 'wait', steps: [['28 May', 'Order sent at ₹412'], ['1 June', 'New price list'], ['5 June', 'Put on hold'], ['Today', 'With purchasing', 1]] }]],
    fix: { say: 'Pay the price we agreed.', button: 'Release ₹2,47,200', keep: 15600, keepFor: '₹26 on 600 tyres' } },
  { id: 'MC-0461', stop: 4, from: 'Mica & Co', due: d(15), since: d(9), reason: 'risk', waits: 'Finance', lines: [['Reflector set', 3800, 65.5]], mark: -2, short: 'New bank account',
    whys: [
      ['Why is it on hold?', 'Their bank account changed three days ago.', { is: 'bank', old: '4410', now: '9027' }],
      ['Why does that matter?', 'The request came from an address we have never seen.', { is: 'mail', from: 'accounts@mica-billing.example', known: 'accounts@mica.example', text: 'Please use our new account from today. It is urgent.' }],
      ['Why is it not settled?', 'Nobody has called the number we already had.', { is: 'wait', steps: [['8 June', 'Email comes in'], ['9 June', 'Put on hold'], ['Today', 'Call not made', 1]] }]],
    fix: { say: 'Call first. If they know nothing about it, pay the old account.', button: 'I called. Use the old account' } },
  { id: 'DP-118', stop: 2, from: 'Dhara Paints', due: d(20), since: d(6), reason: 'risk', waits: 'Finance', lines: [['Powder coat, graphite', 220, 700]], mark: -1, short: 'Already paid once',
    whys: [
      ['Why is it on hold?', 'It looks like one we already paid.', { is: 'twins', a: ['DP-0118', '₹1,54,000', 'Paid 2 June'], b: ['DP-118', '₹1,54,000', 'On hold'], same: 'Same order, same amount' }],
      ['Why are there two?', 'They sent it again and dropped a zero.', { is: 'chars', rows: [['First', 'DP-0118', [3]], ['Second', 'DP-118', []]] }],
      ['Why did they send it again?', 'Their reminder left one day before our payment arrived.', { is: 'wait', steps: [['1 June', 'Reminder with a copy'], ['2 June', 'We pay DP-0118'], ['6 June', 'The copy is held'], ['Today', 'Nothing is owed', 1]] }]],
    fix: { say: 'Nothing to pay. Close it.', button: 'Close it, don’t pay', close: 1 } },
  { id: 'ST-2045', stop: 3, from: 'Sona Threads', due: d(17), since: d(4), reason: 'yes', waits: 'Meera', lines: [['Saddle thread, waxed', 1186, 100]], mark: -2, short: 'Meera is on leave',
    whys: [
      ['Why is it on hold?', 'It waits for Meera’s yes.', { is: 'people', list: [['Asha', 'Checked', 1], ['Meera', 'Waiting', 0], ['Bank', 'Pays', 0]] }],
      ['Why hasn’t she said yes?', 'She is on leave until 22 June.', { is: 'leave', from: 3, to: 21, due: 17 }],
      ['Why can’t someone else?', 'Nobody was named. Rohan may sign up to ₹2 lakh too.', { is: 'people', list: [['Asha', 'Checked', 1], ['Rohan', 'Can sign', 2], ['Bank', 'Pays', 0]] }]],
    fix: { say: 'Let Rohan sign while Meera is away.', button: 'Send it to Rohan' } },
  { id: 'BF-3310', stop: 1, from: 'Bluepeter Freight', due: d(19), since: d(8), reason: 'paper', waits: 'Dock team', lines: [['Pune to Guwahati, 2 lorries', 2, 48200]], mark: 0, short: 'Delivery not confirmed',
    whys: [
      ['Why is it on hold?', 'Nobody has confirmed the delivery.', { is: 'match', docs: [['Order', 1], ['Delivery slip', 0], ['Invoice', 1]] }],
      ['Why not?', 'The lorry came on Saturday night. The guard signed.', { is: 'slip', lines: [['Gate', '2'], ['Time', 'Sat 6 June, 18:40'], ['Boxes', 'not counted']], sign: 'R. Pawar' }],
      ['Why isn’t that enough?', 'Only the dock team can confirm. The slip is still at the gate.', { is: 'wait', steps: [['6 June', 'Guard signs the slip'], ['8 June', 'Put on hold'], ['Today', 'Slip still at gate 2', 1]] }]],
    fix: { say: 'Have the dock count it today.', button: 'Counted. Release it' } },
  { id: 'AL-930', stop: 1, from: 'Alpine Locks', due: d(24), since: d(10), reason: 'count', waits: 'Purchasing', lines: [['Frame lock', 550, 135]], mark: 0, short: '50 more than ordered',
    whys: [
      ['Why is it on hold?', 'We ordered 500 locks. They sent and billed 550.', { is: 'compare', head: 'Frame lock', rows: [['Ordered', '500'], ['Received', '550', 1], ['Billed', '550', 1]] }],
      ['Why 550?', 'They only ship full boxes of 110.', { is: 'boxes', n: 5, each: 110, need: 500 }],
      ['Why is that still open?', 'Nobody said if we keep the other 50. July needs 640.', { is: 'split', count: 1, parts: [['Sent now', 550], ['Still to buy for July', 90, 1]] }]],
    fix: { say: 'Keep all 550. July needs them.', button: 'Release ₹74,250' } },
  { id: 'PC-1180', stop: 0, from: 'Pixel Carton', due: d(26), since: d(8), reason: 'count', waits: 'Design', lines: [['Bicycle box, printed', 800, 57.9], ['Printing plates', 1, 12000]], mark: 1, short: 'A line we didn’t order',
    whys: [
      ['Why is it on hold?', '₹12,000 for printing plates is not in the order.', { is: 'compare', head: 'Printing plates', rows: [['Ordered', '₹0'], ['Billed', '₹12,000', 1]] }],
      ['Why did they add it?', 'Our logo changed after the order, so they cut new plates.', { is: 'mail', from: 'press@pixelcarton.example', known: 'press@pixelcarton.example', text: 'New logo received by phone. We will make new plates.' }],
      ['Why is that still open?', 'It was agreed on the phone. Nothing is in writing.', { is: 'wait', steps: [['1 June', 'Call from design'], ['3 June', 'New plates made'], ['8 June', 'Put on hold'], ['Today', 'With design', 1]] }]],
    fix: { say: 'Pay for the boxes. Ask design about the plates.', button: 'Release ₹46,320', keep: 12000, keepFor: 'printing plates' } },
];
const ready = [
  ['GS-4417', 'Girnar Steel', d(12), [['Tube 25 mm', 1800, 380]], 'Pay by tomorrow and keep ₹13,680.'], ['HC-2208', 'Halda Chains', d(13), [['Chain 8-speed', 866, 250]]], ['BL-077', 'Blue Lotus Packing', d(15), [['Bubble wrap, roll', 283, 300]]], ['OC-6121', 'Orbit Couriers', d(15), [['Parcels, May', 326, 130]]],
  ['CE-06', 'Chakan Estates', d(18), [['Rent, June', 1, 360000]]], ['VS-319', 'Vanya Saddles', d(19), [['City saddle', 428, 450]]], ['PS-0626', 'Peepal Software', d(22), [['Licences', 22, 2950]]], ['ZT-881', 'Zenith Tools', d(25), [['Torque wrench', 25, 5150]]], ['GS-4431', 'Girnar Steel', d(30), [['Tube 32 mm', 1280, 400]]], ['HC-2219', 'Halda Chains', d(3, 7), [['Chain 8-speed', 793, 250]]],
].map(([id, from, due, lines, urgent]) => ({ id, from, due, lines, urgent, state: 'ready' }));
const paid = [['GS-4390', 'Girnar Steel', d(3), [['Tube 25 mm', 1550, 380]]], ['DP-0118', 'Dhara Paints', d(2), [['Powder coat, graphite', 220, 700]]], ['CE-05', 'Chakan Estates', d(4), [['Rent, May', 1, 360000]]], ['HC-2197', 'Halda Chains', d(5), [['Chain 8-speed', 640, 250]]], ['VS-302', 'Vanya Saddles', d(9), [['City saddle', 300, 450]]], ['OC-6098', 'Orbit Couriers', d(10), [['Parcels, April', 298, 130]]]].map(([id, from, due, lines]) => ({ id, from, due, lines, state: 'paid', on: due }));

export const fresh = () => structuredClone([...held.map((i) => ({ ...i, state: 'held' })), ...ready, ...paid]).map((i) => ({ ...i, total: i.lines.reduce((s, [, n, p]) => s + n * p, 0) }));
const DAY = 864e5, W = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July'];
export const days = (a, b = TODAY) => Math.round((a - b) / DAY);
export const rupee = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
export const lakh = (n) => '₹' + (Math.abs(n) < 1e5 ? Math.round(n).toLocaleString('en-IN') : (n / 1e5).toFixed(n >= 1e6 ? 1 : 2).replace(/\.?0+$/, '') + ' lakh');
export const date = (x) => `${x.getDate()} ${M[x.getMonth()]}`;
export const due = (x) => { const n = days(x); return n < 0 ? `${-n} days late` : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 7 ? W[x.getDay()] : date(x); };
export const plural = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`;
