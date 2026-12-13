import { useId, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Mail, ExternalLink } from 'lucide-react';
import { useAnalytics } from '../../services/analytics';

const SUBSCRIBE_URL = 'https://racoelho.com.br/api/email';

const links = [
  { key: 'tools', href: 'https://racoelho.com.br/ferramentas?ref=rmq' },
  { key: 'post', href: 'https://racoelho.com.br/posts/da-pra-fazer-fila-sem-rabbitmq-protokol?ref=rmq' },
];

type Status = 'idle' | 'sending' | 'success' | 'error';

interface NewsletterCardProps {
  source: 'learn' | 'header';
  className?: string;
}

export function NewsletterCard({ source, className = '' }: NewsletterCardProps) {
  const { t } = useTranslation();
  const { trackEvent } = useAnalytics();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const titleId = useId();
  const inputId = useId();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (status === 'sending') return;
    setStatus('sending');

    try {
      const response = await fetch(SUBSCRIBE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
        signal: AbortSignal.timeout(15000),
      });
      const data: { success?: boolean } = await response.json();
      if (!response.ok || !data.success) throw new Error('subscribe failed');

      setStatus('success');
      trackEvent({ name: 'newsletter_subscribe', category: 'Newsletter', properties: { source } });
    } catch {
      setStatus('error');
    }
  };

  return (
    <section
      aria-labelledby={titleId}
      className={`bg-rmq-dark rounded-xl border border-rmq-light p-4 md:p-6 ${className}`}
    >
      <h2 id={titleId} className="flex items-center gap-2 text-lg font-semibold text-white mb-2">
        <Mail size={20} className="text-rmq-orange flex-shrink-0" />
        {t('newsletter.title')}
      </h2>
      <p className="text-gray-400 text-sm mb-4">{t('newsletter.description')}</p>

      {status === 'success' ? (
        <p role="status" className="text-rmq-success text-sm font-medium">
          {t('newsletter.success')}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <label htmlFor={inputId} className="sr-only">
            {t('newsletter.emailLabel')}
          </label>
          <input
            id={inputId}
            type="email"
            name="email"
            required
            autoComplete="email"
            className="input flex-1 min-w-0"
            placeholder={t('newsletter.placeholder')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={status === 'sending'}
          />
          <button
            type="submit"
            className="btn btn-primary text-sm disabled:opacity-60"
            disabled={status === 'sending'}
          >
            {t(status === 'sending' ? 'newsletter.sending' : 'newsletter.submit')}
          </button>
        </form>
      )}

      {status === 'error' && (
        <p role="alert" className="text-red-400 text-sm mt-2">
          {t('newsletter.error')}
        </p>
      )}

      <ul className="flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-2 mt-4 text-sm">
        {links.map((link) => (
          <li key={link.key}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-rmq-accent hover:underline"
            >
              {t(`newsletter.links.${link.key}`)}
              <ExternalLink size={12} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
