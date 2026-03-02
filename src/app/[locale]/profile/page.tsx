import { EnhancedProfilePage } from '../../../components/features/profile';
import { Suspense } from 'react';

export default function Profile() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <EnhancedProfilePage />
    </Suspense>
  );
}
