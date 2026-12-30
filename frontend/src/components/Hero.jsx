import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  FaArrowRight,
  FaCalendarCheck,
  FaCity,
  FaCompass,
  FaMountain,
  FaUsers,
  FaWater,
} from "react-icons/fa";
import styles from "./Hero.module.css";

const Hero = () => {
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const explorePath = isLoggedIn ? "/tours" : "/login";

  return (
    <main className={styles.homePage}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <span className={styles.heroEyebrow}>
              <FaCompass aria-hidden="true" /> Your next story starts here
            </span>
            <h1>Step outside. Come back with a story.</h1>
            <p>
              Find a trip that feels like you. Pick your dates, bring your people,
              and let Yatra take care of the plan.
            </p>
            <div className={styles.heroActions}>
              <Link className={styles.primaryAction} to={explorePath}>
                {isLoggedIn ? "Explore tours" : "Start exploring"}
                <FaArrowRight aria-hidden="true" />
              </Link>
              <a className={styles.secondaryAction} href="#how-it-works">
                How it works
              </a>
            </div>
            <div className={styles.heroNote}>
              <FaUsers aria-hidden="true" /> Thoughtful trips, made easy to book
            </div>
          </div>

          <div className={styles.heroCard} aria-label="Plan your next trip in three steps">
            <div className={styles.heroCardTop}>
              <span className={styles.heroCardIcon}><FaCompass aria-hidden="true" /></span>
              <span className={styles.heroCardLabel}>A little more out there</span>
            </div>
            <h2>Make room for a different view.</h2>
            <p>From the first idea to the final passenger, your trip stays in one place.</p>
            <div className={styles.heroCardSteps}>
              <span><b>01</b> Find your tour</span>
              <span><b>02</b> Choose a date</span>
              <span><b>03</b> Bring your people</span>
            </div>
          </div>
        </div>
        <a className={styles.scrollCue} href="#discover" aria-label="Scroll to discover tours">
          <span />
        </a>
      </section>

      <section className={styles.discoverSection} id="discover">
        <div className={styles.sectionHeading}>
          <div>
            <span className={styles.sectionEyebrow}>Find your kind of away</span>
            <h2>What are you in the mood for?</h2>
          </div>
          <Link className={styles.textLink} to={explorePath}>
            Browse tours <FaArrowRight aria-hidden="true" />
          </Link>
        </div>

        <div className={styles.categoryGrid}>
          <Link className={`${styles.categoryCard} ${styles.mountainCard}`} to={explorePath}>
            <span className={styles.categoryIcon}><FaMountain aria-hidden="true" /></span>
            <span className={styles.categoryText}><strong>Mountain air</strong><small>Find your next high point</small></span>
            <FaArrowRight className={styles.categoryArrow} aria-hidden="true" />
          </Link>
          <Link className={`${styles.categoryCard} ${styles.waterCard}`} to={explorePath}>
            <span className={styles.categoryIcon}><FaWater aria-hidden="true" /></span>
            <span className={styles.categoryText}><strong>By the water</strong><small>Slow down by the shore</small></span>
            <FaArrowRight className={styles.categoryArrow} aria-hidden="true" />
          </Link>
          <Link className={`${styles.categoryCard} ${styles.cityCard}`} to={explorePath}>
            <span className={styles.categoryIcon}><FaCity aria-hidden="true" /></span>
            <span className={styles.categoryText}><strong>City discoveries</strong><small>See somewhere familiar differently</small></span>
            <FaArrowRight className={styles.categoryArrow} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className={styles.stepsSection} id="how-it-works">
        <div className={styles.stepsIntro}>
          <span className={styles.sectionEyebrow}>Your trip, without the fuss</span>
          <h2>Three steps to getting out there.</h2>
          <p>Choose a tour, pick an available date, and add the people coming with you.</p>
        </div>
        <div className={styles.stepsGrid}>
          <article className={styles.stepCard}>
            <span className={styles.stepNumber}>01</span>
            <span className={styles.stepIcon}><FaCompass aria-hidden="true" /></span>
            <h3>Choose your tour</h3>
            <p>Explore trip details, locations, guides, and what each tour includes.</p>
          </article>
          <article className={styles.stepCard}>
            <span className={styles.stepNumber}>02</span>
            <span className={styles.stepIcon}><FaCalendarCheck aria-hidden="true" /></span>
            <h3>Pick a date</h3>
            <p>Check the available departures and choose the one that works for you.</p>
          </article>
          <article className={styles.stepCard}>
            <span className={styles.stepNumber}>03</span>
            <span className={styles.stepIcon}><FaUsers aria-hidden="true" /></span>
            <h3>Bring your people</h3>
            <p>Add passenger details and keep your booking together in one place.</p>
          </article>
        </div>
      </section>

      <section className={styles.finalCta}>
        <div>
          <span className={styles.sectionEyebrow}>A new place is waiting</span>
          <h2>Ready to make a plan?</h2>
          <p>Take a look at the trips and find one that feels right.</p>
        </div>
        <Link className={styles.primaryAction} to={explorePath}>
          {isLoggedIn ? "Explore tours" : "Get started"}
          <FaArrowRight aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
};

export default Hero;
