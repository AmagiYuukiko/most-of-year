import { ErrorBoundary } from '@/components/ErrorBoundary';
import { YearMostApp } from '@/components/YearMostApp';

export default function HomePage() {
  return (
    <ErrorBoundary>
      <YearMostApp />
    </ErrorBoundary>
  );
}
