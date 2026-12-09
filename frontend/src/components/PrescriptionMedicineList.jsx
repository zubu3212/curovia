import React, { useEffect, useState } from 'react';
import { Pill } from 'lucide-react';
import client from '../api/client';
import { useDisplayPreferences } from '../context/DisplayPreferences';

export default function PrescriptionMedicineList({ documentId }) {
  const { t } = useDisplayPreferences();
  const [medicines, setMedicines] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await client.get(`/api/prescriptions/${encodeURIComponent(documentId)}/instructions`);
        if (!response.success || !Array.isArray(response.data)) throw new Error('Could not load instructions');
        if (active) {
          setMedicines(response.data.filter((item) =>
            (item.itemType === 'MEDICATION' || item.itemType === 'MEDICATION_NOTICE') &&
            (item.confirmationStatus === 'CONFIRMED' || item.confirmationStatus === 'EDITED')
          ));
        }
      } catch {
        if (active) setFailed(true);
      }
    }
    load();
    return () => { active = false; };
  }, [documentId]);

  if (failed) {
    return <p role="alert" className="text-sm text-red-700">
      {t('এই প্রেসক্রিপশনের ওষুধ লোড করা যায়নি।', 'Could not load medicines for this prescription.')}
    </p>;
  }
  if (medicines.length === 0) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
        <Pill size={18} aria-hidden="true" /> {t('এই প্রেসক্রিপশনের নিশ্চিত ওষুধ', 'Confirmed medicines for this prescription')} ({medicines.length})
      </h2>
      <ul className="space-y-2">
        {medicines.map((item) => {
          const schedule = item.userEditedInstruction ?? item.instructionText;
          return (
            <li key={item.instructionId} className="rounded-xl border border-slate-200 px-3 py-2">
              <span className="font-semibold text-slate-900">{item.userEditedName ?? item.itemName}</span>
              {schedule && <p className="text-sm text-slate-700">{schedule}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
