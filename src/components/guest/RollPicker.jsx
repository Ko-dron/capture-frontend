import { forwardRef } from 'react';
import { ACCEPTED_UPLOADS } from '../../utils/constants';

// Hidden multi-file input for "Choose from camera roll".
const RollPicker = forwardRef(function RollPicker({ onFiles }, ref) {
  return (
    <input ref={ref} type="file" multiple accept={ACCEPTED_UPLOADS} className="sr-only" tabIndex={-1} aria-hidden="true"
      onChange={(e) => { const f = [...(e.target.files || [])]; e.target.value = ''; if (f.length) onFiles(f); }} />
  );
});

export default RollPicker;
