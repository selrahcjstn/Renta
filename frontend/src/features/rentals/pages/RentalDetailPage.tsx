import { useParams } from 'react-router';
import { RequestDetail } from '../components/RequestDetail';

/** A rental request with its agreement and tracking (design.md 12.9, 12.10). */
export function RentalDetailPage() {
  const { id = '' } = useParams();
  return <RequestDetail id={id} />;
}
