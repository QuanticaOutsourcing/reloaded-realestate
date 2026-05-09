import { PropertyForm } from './PropertyForm';

export default function NewPropertyPage(): JSX.Element {
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Nuovo immobile</h1>
      <PropertyForm />
    </div>
  );
}
