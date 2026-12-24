import { useState, type FormEvent } from 'react';
import { lookupProfile, refreshProfile } from './api';
import type { ProfileResponse } from './types';

function isLinkedInProfileUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return (
      url.protocol === 'https:' &&
      (url.hostname === 'www.linkedin.com' || url.hostname === 'linkedin.com') &&
      /^\/in\/[^/?#]+\/?$/.test(url.pathname)
    );
  } catch {
    return false;
  }
}

function displayValue(value: string | null | undefined): string {
  return value?.trim() || 'Not provided';
}

function App() {
  const [url, setUrl] = useState('');
  const [result, setResult] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!isLinkedInProfileUrl(url)) {
      setError('Enter a valid LinkedIn profile URL, for example https://www.linkedin.com/in/example-profile/');
      return;
    }

    setLoading(true);
    setResult(null);
    try {
      setResult(await lookupProfile(url.trim()));
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Unable to load this profile');
    } finally {
      setLoading(false);
    }
  };

  const refreshCurrentProfile = async () => {
    if (!result) {
      return;
    }

    setError(null);
    setRefreshing(true);
    try {
      setResult(await refreshProfile(result.data.linkedinUrl));
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Unable to refresh this profile');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-sky-400">
            LinkedIn Profile Viewer
          </p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Professional profile lookup</h1>
        </header>

        <form onSubmit={submit} className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
          <label htmlFor="profile-url" className="mb-2 block text-sm font-semibold text-slate-200">
            LinkedIn profile URL
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="profile-url"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://www.linkedin.com/in/example-profile/"
              aria-describedby={error ? 'profile-error' : undefined}
              aria-invalid={Boolean(error)}
              className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            />
            <button
              type="submit"
              disabled={loading || refreshing}
              className="rounded-xl bg-sky-500 px-5 py-3 font-bold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Looking up...' : 'View profile'}
            </button>
          </div>
        </form>

        {loading && (
          <section className="mt-6 animate-pulse rounded-2xl border border-slate-800 bg-slate-900 p-6" aria-live="polite">
            <div className="h-5 w-40 rounded bg-slate-700" />
            <div className="mt-4 h-4 w-64 max-w-full rounded bg-slate-800" />
          </section>
        )}

        {error && (
          <section id="profile-error" role="alert" className="mt-6 rounded-2xl border border-red-900/70 bg-red-950/40 p-5 text-red-200">
            <h2 className="font-bold">Profile unavailable</h2>
            <p className="mt-1 text-sm">{error}</p>
          </section>
        )}

        {result && (
          <article className="mt-6 space-y-6">
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                {result.data.profileImage ? (
                  <img
                    src={result.data.profileImage}
                    alt={result.data.name}
                    className="h-24 w-24 rounded-2xl object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-sky-500 text-3xl font-black text-slate-950">
                    {result.data.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-bold">{displayValue(result.data.name)}</h2>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${result.meta.source === 'mock' ? 'bg-amber-400 text-amber-950' : 'bg-emerald-400 text-emerald-950'}`}>
                      {result.meta.source === 'mock' ? 'Mock data' : 'Live data'}
                    </span>
                    {result.meta.cached && (
                      <span className="rounded-full bg-slate-700 px-2.5 py-1 text-xs font-bold text-slate-200">Cached</span>
                    )}
                    {result.meta.stale && (
                      <span className="rounded-full bg-orange-300 px-2.5 py-1 text-xs font-bold text-orange-950">Stale data</span>
                    )}
                  </div>
                  <p className="mt-1 text-slate-300">{displayValue(result.data.headline)}</p>
                  <p className="mt-1 text-sm text-slate-400">{displayValue(result.data.location)}</p>
                  {result.data.currentCompany && (
                    <p className="mt-1 text-sm text-sky-300">{result.data.currentCompany}</p>
                  )}
                  <a
                    href={result.data.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block text-sm font-semibold text-sky-400 hover:text-sky-300"
                  >
                    Open LinkedIn profile
                  </a>
                </div>
              </div>
            </section>

            {result.meta.stale && (
              <section className="flex flex-col gap-3 rounded-xl border border-orange-800 bg-orange-950/40 p-4 text-sm text-orange-200 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p role="status">Showing the saved profile because its freshness period has passed. Last fetched {new Date(result.meta.fetchedAt).toLocaleString()}.</p>
                  <p className="mt-1 text-xs text-orange-300">
                    {result.meta.source === 'socialfetch'
                      ? 'Refreshing calls SocialFetch and may use credits. It only happens when you choose to refresh.'
                      : 'Refreshing requests the profile from the currently selected provider.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={refreshing || loading}
                  onClick={refreshCurrentProfile}
                  className="shrink-0 rounded-lg bg-orange-300 px-4 py-2 font-bold text-orange-950 transition hover:bg-orange-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {refreshing
                    ? 'Refreshing...'
                    : result.meta.source === 'socialfetch'
                      ? 'Refresh from SocialFetch'
                      : 'Refresh profile'}
                </button>
              </section>
            )}

            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
              <h2 className="text-xl font-bold">About</h2>
              <p className="mt-3 whitespace-pre-wrap leading-7 text-slate-300">{displayValue(result.data.summary)}</p>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
              <h2 className="text-xl font-bold">Experience</h2>
              {result.data.experiences.length === 0 ? (
                <p className="mt-3 text-slate-400">Not provided</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {result.data.experiences.map((item, index) => (
                    <div key={`${item.company}-${item.title}-${index}`} className="border-l-2 border-sky-500 pl-4">
                      <h3 className="font-bold">{displayValue(item.title)}</h3>
                      <p className="text-sm text-slate-300">{displayValue(item.company)}</p>
                      <p className="text-sm text-slate-500">
                        {displayValue(item.startDate)} - {item.current ? 'Present' : displayValue(item.endDate)}
                      </p>
                      {item.location && <p className="mt-1 text-sm text-slate-400">{item.location}</p>}
                      {item.description && <p className="mt-2 text-sm leading-6 text-slate-300">{item.description}</p>}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
                <h2 className="text-xl font-bold">Education</h2>
                {result.data.educations.length === 0 ? (
                  <p className="mt-3 text-slate-400">Not provided</p>
                ) : (
                  <div className="mt-4 space-y-4">
                    {result.data.educations.map((item, index) => (
                      <div key={`${item.school}-${item.degree}-${index}`}>
                        <h3 className="font-bold">{displayValue(item.school)}</h3>
                        <p className="text-sm text-slate-300">{displayValue(item.degree)}</p>
                        {item.fieldOfStudy && <p className="text-sm text-slate-400">{item.fieldOfStudy}</p>}
                        <p className="mt-1 text-sm text-slate-500">
                          {displayValue(item.startDate)} - {displayValue(item.endDate)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
                <h2 className="text-xl font-bold">Skills</h2>
                {result.data.skills.length === 0 ? (
                  <p className="mt-3 text-slate-400">Not provided</p>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {result.data.skills.map((skill) => (
                      <span key={skill} className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-200">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </article>
        )}
      </div>
    </main>
  );
}

export default App;
