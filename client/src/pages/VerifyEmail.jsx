import { useSearchParams } from 'react-router-dom';

// Opened from the email link: /verify-email?token=abc123
// Sending the token to the backend comes with Epic 2.
function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  return <div>{token ? `Verifying token: ${token}` : 'Missing verification token'}</div>;
}

export default VerifyEmail;
