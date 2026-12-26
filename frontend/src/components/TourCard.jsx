import { Link } from "react-router-dom";
import { FaStar } from "react-icons/fa";
import styles from "./TourCard.module.css";

const TourCard = ({ tour }) => {
  const rating = Number(tour.ratingsAverage);
  const location = tour.startLocation?.description || tour.startLocation?.address;

  return (
    <div className="col-xxl-3 col-lg-4 col-sm-6 col-12 mb-4">
      <article className={styles.card}>
        <Link
          to={`/tours/${tour._id}`}
          className={styles.imageLink}
          aria-label={`View ${tour.name}`}
        >
          <img
            src={`https://toursapi-apoorv.onrender.com/img/tours/${tour.imageCover}`}
            className={styles.image}
            alt={tour.name}
            loading="lazy"
          />
          <span className={styles.duration}>{tour.duration} days</span>
        </Link>
        <div className={styles.content}>
          {location && <p className={styles.location}>{location}</p>}
          <h2 className={styles.title}>{tour.name}</h2>
          <p className={styles.summary}>{tour.summary}</p>
          <div className={styles.meta}>
            <span>
              <span className={styles.metaLabel}>Group size</span>
              <strong>Up to {tour.maxGroupSize}</strong>
            </span>
            {Number.isFinite(rating) && (
              <span>
                <span className={styles.metaLabel}>Rating</span>
                <strong><FaStar className={styles.ratingStar} aria-hidden="true" /> {rating.toFixed(1)}</strong>
                <span className={styles.reviewCount}>{tour.ratingsQuantity || 0} reviews</span>
              </span>
            )}
          </div>
          <div className={styles.footer}>
            <p className={styles.price}>
              <span>From</span> ${Number(tour.price).toLocaleString()}
            </p>
            <Link to={`/tours/${tour._id}`} className={styles.explore}>
              View tour <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
};

export default TourCard;
