/** The landing page, until Task 11 replaces it: the headline and the way into the app. */
export default function Home() {
  return (
    <main id="top">
      <section className="hero hero--statement" data-enter aria-labelledby="hero-h">
        <div className="wrap">
          <div className="hero-text hero__in">
            <div>
              <h1 id="hero-h">Salary streams with guaranteed notice pay</h1>
              <p className="hero__lead">
                Employers and AI agents pay workers every second in tUSD8. Firing only starts a notice period that is already escrowed.
              </p>
              <div className="btn-row">
                <a className="btn btn--primary" href="/app">Open the app</a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
