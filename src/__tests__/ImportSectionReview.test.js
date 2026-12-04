import React, { useState } from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import ImportSectionReview from '../components/resume/ImportSectionReview';
import { parseImportSections } from '../utils/importSections';

test('populated fields keep accessible names while entries are corrected and reordered', () => {
  let id = 0;
  global.crypto = { randomUUID: () => `review-${id++}` };
  const confirm = jest.fn();
  function Review() {
    const [review, setReview] = useState(() => parseImportSections('Summary\nBuilds tools.\nExperience\nEngineer | First\nOriginal work\n\nLead | Second\nLater work'));
    return <ImportSectionReview review={review} onChange={setReview} onConfirm={() => confirm(review)} onCancel={() => {}} />;
  }
  render(<Review />);
  expect(screen.getByLabelText('Summary', { exact: true })).toHaveValue('Builds tools.');
  const first = within(screen.getByRole('group', { name: 'Experience 1', exact: true }));
  fireEvent.change(first.getByLabelText('Company', { exact: true }), { target: { value: 'Corrected' } });
  fireEvent.click(first.getByRole('button', { name: 'Move down' }));
  expect(within(screen.getByRole('group', { name: 'Experience 2', exact: true })).getByLabelText('Company', { exact: true })).toHaveValue('Corrected');
  fireEvent.click(screen.getByRole('button', { name: 'Confirm source and continue' }));
  expect(confirm.mock.calls[0][0].draft.experiences.map(entry => entry.company)).toEqual(['Second', 'Corrected']);
  expect(confirm.mock.calls[0][0].originalText).toContain('Engineer | First');
});
