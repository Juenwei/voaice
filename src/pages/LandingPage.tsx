
import { Link } from "react-router-dom";
import Navbar from "../components/landing-page/navbar";
import "../styles/landing-page.css";

import heroBackground1 from "../assets/landing-page/hero-bg.png";
import heroBackground from "../assets/landing-page/hero-background.png";
import voaiceLogo from "../assets/voaice-logo.png";
import sodaWaveIcon from "../assets/landing-page/soda-wave-icon.png";
import tapSpeakImage from "../assets/landing-page/tap-speak.png";
import readAloudImage from "../assets/landing-page/read-aloud-studio.png";
import personalisedIcon from "../assets/landing-page/personalised-learning.png";
import speechIcon from "../assets/landing-page/speech-recognition.png";
import progressIcon from "../assets/landing-page/progress-monitoring.png";
import sodaIcon from "../assets/landing-page/soda-analysis.png";
import catMascot from "../assets/mascot/cat-mascot1.png";

function LandingPage() {
  return (
    <div className="landing-page">
      <Navbar />

      {/* HERO / HOME SECTION */}
      <section
        className="hero-section"
        id="home"
        style={{
          backgroundImage: `url(${heroBackground1})`,
        }}
      >
        <div className="hero-container">
          <div className="hero-content">

            <h1>
              voAIce: <span>Speech Buddy</span>
            </h1>

            <h2 className="hero-motto">
              Every Little Voice Deserves to Be Heard!
            </h2>

            <p>
              voAIce is an AI-powered speech practice platform designed
              to help young children develop their speaking and
              pronunciation skills through fun and interactive activities.
              Children can practise through picture-based speaking
              activities and guided reading exercises.
            </p>

            {/* SODA INFORMATION BOX */}
            <div className="hero-soda-box">
              <div className="hero-soda-icon">
                <img
                  src={sodaWaveIcon}
                  alt="Speech waveform icon"
                  className="hero-soda-icon-image"
                />
              </div>

              <p>
                Using the <strong>SODA framework</strong> (Substitution,
                Omission, Distortion and Addition), voAIce analyses
                children's speech performance to identify possible
                pronunciation errors and monitor their progress.
              </p>
            </div>

            {/* LOGIN AND REGISTER BUTTONS */}
            <div className="hero-buttons">
              <Link to="/login" className="primary-button">
                Login to voAIce
              </Link>

              <Link to="/register" className="secondary-button">
                Register as a Parent
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="features-section" id="features">

        {/* FEATURES HEADING */}
        <div className="features-heading">
          <h2>What Can voAIce Do?</h2>

          <div className="features-subtitle">
            Learning Through Play, Growing Through Practice
          </div>

          <p>
            Discover interactive learning activities powered by AI technology,
            with speech analysis using the SODA framework to support your
            child's speaking growth.
          </p>
        </div>

        {/* ACTIVITY CARDS */}
        <div className="features-image-grid">

          {/* TAP & SPEAK */}
          <div className="features-image-card">
            <img
              src={tapSpeakImage}
              alt="Tap and Speak - Picture flashcard speaking practice"
            />
          </div>

          {/* READ-ALOUD STUDIO */}
          <div className="features-image-card">
            <img
              src={readAloudImage}
              alt="Read-Aloud Studio - Reading and pronunciation practice"
            />
          </div>

        </div>

        {/* BENEFITS SECTION */}
        <section className="benefits-section">
          <div className="benefits-container">

            <div className="benefit-item">
              <img
                src={personalisedIcon}
                alt="Personalised Learning"
              />
              <h3>
                Personalised
                <br />
                Learning Levels
              </h3>
            </div>

            <div className="benefit-item">
              <img
                src={speechIcon}
                alt="Speech Recognition"
              />
              <h3>
                AI-Powered
                <br />
                Speech Recognition
              </h3>
            </div>

            <div className="benefit-item">
              <img
                src={progressIcon}
                alt="Progress Monitoring"
              />
              <h3>
                Practice
                <br />
                Progress Monitoring
              </h3>
            </div>

            <div className="benefit-item">
              <img
                src={sodaIcon}
                alt="SODA Analysis"
              />
              <h3>
                SODA-Based
                <br />
                Speech Analysis
              </h3>
            </div>

          </div>
        </section>

      </section>

      {/* SODA FRAMEWORK SECTION */}
      <section className="soda-section section-padding" id="soda">
        <div className="section-container">

          <div className="section-heading centered-heading">
            <h2>
              Understanding SODA
              <span>A Guide to Speech Sound Patterns</span>
            </h2>
          </div>

          {/* SODA INTRODUCTION */}
          <div className="soda-introduction">

            <div>
              <h3>What is SODA?</h3>
              <p>
                A framework that categorises speech sound errors
                into four types.
              </p>
            </div>

            <div>
              <h3>How voAIce Uses SODA</h3>
              <p>
                voAIce uses the SODA framework to analyse children's
                speech, identify possible pronunciation error patterns
                and generate understandable analysis results to help
                monitor their progress.
              </p>
            </div>

          </div>

          {/* SODA CATEGORIES */}
          <div className="soda-grid">

            <article className="soda-card soda-s">
              <div className="soda-letter">S</div>
              <h3>Substitution</h3>
              <p>Replacing a sound with another.</p>
              <div className="soda-example">
                Example: "tat" instead of "cat"
              </div>
            </article>

            <article className="soda-card soda-o">
              <div className="soda-letter">O</div>
              <h3>Omission</h3>
              <p>Leaving out or missing a sound.</p>
              <div className="soda-example">
                Example: "ca" instead of "cat"
              </div>
            </article>

            <article className="soda-card soda-d">
              <div className="soda-letter">D</div>
              <h3>Distortion</h3>
              <p>Producing a sound inaccurately.</p>
              <div className="soda-example">
                Example: An unclear "s" sound
              </div>
            </article>

            <article className="soda-card soda-a">
              <div className="soda-letter">A</div>
              <h3>Addition</h3>
              <p>
                Adding an extra sound that is not part of the word.
              </p>
              <div className="soda-example">
                Example: An extra sound in "blue"
              </div>
            </article>

          </div>

          {/* SODA NOTE */}
          <div className="soda-note">
            Note: SODA analysis is AI-assisted and intended to support
            practice monitoring. It does not replace professional
            speech-language assessment or provide a clinical diagnosis.
          </div>

        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section className="how-section section-padding">
        <div className="section-container">

          <div className="section-heading centered-heading">
            <span className="section-label">
              GETTING STARTED
            </span>

            <h2>
              How It Works
              <span> Four Simple Steps</span>
            </h2>
          </div>

          <div className="steps-grid">

            <div className="step-card">
              <div className="step-icon">🎙️</div>
              <span className="step-number">01</span>
              <h3>Capture Speech</h3>
              <p>Record the child's spoken response.</p>
            </div>

            <div className="step-card">
              <div className="step-icon">🔊</div>
              <span className="step-number">02</span>
              <h3>Speech Recognition</h3>
              <p>AI processes the recorded speech.</p>
            </div>

            <div className="step-card">
              <div className="step-icon">🔎</div>
              <span className="step-number">03</span>
              <h3>SODA Analysis</h3>
              <p>
                Identify possible SODA error patterns (S, O, D, A).
              </p>
            </div>

            <div className="step-card">
              <div className="step-icon">📋</div>
              <div className="step-number">04</div>
              <h3>Performance Report</h3>
              <p>
                Generate analysis results for parents and therapists
                to review.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* =========================
          CTA SECTION
      ========================= */}
      <section className="landing-cta">
        <div className="landing-cta-container">
          <div className="landing-cta-content">
            <span className="landing-cta-eyebrow">
              YOUR CHILD'S SPEECH JOURNEY STARTS HERE
            </span>

            <h2>
              Every Little Voice
              <br />
              Deserves a <span>Chance.</span>
            </h2>

            <p>
              Give your child a supportive space to practise speaking,
              build confidence and grow through fun interactive activities.
            </p>

            <a href="/login" className="landing-cta-button">
              Get Started
              <span aria-hidden="true">→</span>
            </a>

            <div className="landing-cta-note">
              <span className="landing-cta-dot"></span>
              Fun learning. Meaningful progress.
            </div>
          </div>

          <div className="landing-cta-visual">
            <div className="landing-cta-circle"></div>

            <img
              src={catMascot}
              alt="Friendly voAIce cat mascot"
              className="landing-cta-mascot"
            />

            <div className="landing-cta-floating-card">
              <span className="landing-cta-floating-icon">
                <span aria-hidden="true">💬</span>
              </span>
              <div>
                <strong>Let's practise!</strong>
                <small>Every word counts.</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================
          FOOTER
      ========================= */}
      <footer className="landing-footer">
        <div className="landing-footer-container">
          {/* Brand */}
          <div className="landing-footer-brand">
            <img
            src={voaiceLogo}
            alt="voAIce Speech Buddy"
            className="landing-footer-logo"
            />

            <p>
              An AI-powered speech practice platform helping
              young children develop their speaking and
              pronunciation skills through fun and interactive activities.
            </p>

            <span className="landing-footer-motto">
              Every Little Voice Deserves to Be Heard!
            </span>
          </div>

          {/* Explore */}
          <div className="landing-footer-column">
            <h3>Explore</h3>
            <a href="#home">Home</a>
            <a href="#features">Our Features</a>
            <a href="#soda">SODA Framework</a>
            <a href="#how-it-works">How It Works</a>
          </div>

          {/* Get Started */}
          <div className="landing-footer-column">
            <h3>Get Started</h3>
            <a href="/login">Login</a>
            <a href="/register">Parent Registration</a>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="landing-footer-bottom">
          <p>
            © {new Date().getFullYear()} voAIce: Speech Buddy.
            All rights reserved.
          </p>

          <p>Made with care for every little voice ♡</p>
        </div>
      </footer>

    </div>
  );
}

export default LandingPage;
