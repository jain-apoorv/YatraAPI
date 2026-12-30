import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchBookings } from "../store/slices/bookingSlice";
import { apiURL, authHeaders, requestJson } from "../store/apiRequest";
import styles from "./MyBookings.module.css";
import retrunArrow from "../assets/arrow-return-left.svg";

const MyBookings = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { bookings, loading, error } = useSelector((state) => state.booking);
  const { user } = useSelector((state) => state.auth);
  const [submittedReviews, setSubmittedReviews] = useState([]);
  const [ratingForms, setRatingForms] = useState({});
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const loadSubmittedReviews = useCallback(async () => {
    try {
      const res = await requestJson(`${apiURL}/reviews/my-submitted`, {
        headers: authHeaders(false),
      });
      setSubmittedReviews(res?.data?.reviews || []);
    } catch {
      // Non-blocking for bookings display
    }
  }, []);

  useEffect(() => {
    dispatch(fetchBookings());
    loadSubmittedReviews();
  }, [dispatch, loadSubmittedReviews]);

  const handleViewDetails = (bookingId) => {
    navigate(`/bookings/${bookingId}`);
  };

  const hasRatedGuide = (tourId, guideId) =>
    submittedReviews.some(
      (r) =>
        r.type === "guide_rating" &&
        (r.tour?._id || r.tour) === tourId &&
        (r.targetUser?._id || r.targetUser) === guideId
    );

  const handleRateGuide = async (tourId, guideId) => {
    const key = `${tourId}_${guideId}`;
    const form = ratingForms[key] || { rating: 5, comment: "" };
    try {
      await requestJson(`${apiURL}/reviews/guide`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({
          tourId,
          guideId,
          rating: Number(form.rating),
          comment: form.comment || "",
        }),
      });
      setFeedback({ type: "success", text: "Thank you! Your internal guide rating was recorded." });
      await loadSubmittedReviews();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    }
  };

  return (
    <div className={`container py-4 ${styles.myBookings}`}>
      <button
        className="btn btn-outline-secondary mb-3 d-flex align-items-center gap-2"
        onClick={() => navigate("/tours")}
      >
        <img src={retrunArrow} alt="Back" width="20" height="20" />
        <span>Back to Tours</span>
      </button>

      <h1 className="mb-4 fw-bold text-primary">My Bookings</h1>

      {feedback.text && (
        <div className={`alert alert-${feedback.type}`} role="alert">
          {feedback.text}
        </div>
      )}

      {loading && <p>Loading your bookings…</p>}
      {error && <p className="text-danger">Error: {error}</p>}

      {!loading && bookings.length === 0 && (
        <p>No bookings yet. Start exploring tours and make a booking!</p>
      )}

      <div className="row">
        {bookings.map((booking) => {
          const tour = booking.tour;
          const needsGuide = tour?.needsGuideAlert || !tour?.guides?.length;
          const isCompleted = tour?.status === "completed";

          return (
            <div key={booking._id} className="col-md-4 mb-4">
              <div className="card shadow-sm h-100">
                <div className="card-body d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <h5 className="card-title text-secondary">
                        {tour?.name || "Tour"}
                      </h5>
                      {isCompleted && (
                        <span className="badge bg-secondary">Completed</span>
                      )}
                    </div>

                    {needsGuide && !isCompleted && (
                      <div className="alert alert-warning py-1 px-2 small mb-2">
                        Guide reassignment in progress
                      </div>
                    )}

                    <p className="mb-1">
                      <strong>Start Date:</strong>{" "}
                      {new Date(booking.startDate).toDateString()}
                    </p>
                    <p className="mb-3">
                      <strong>Passengers:</strong> {booking.passengers.length}
                    </p>
                  </div>

                  <div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleViewDetails(booking._id)}
                    >
                      View Details
                    </button>

                    {isCompleted &&
                      user?.role === "user" &&
                      tour?.guides?.length > 0 && (
                        <div className="mt-3 pt-2 border-top">
                          <small className="fw-semibold d-block mb-2">
                            Rate Your Guide (Internal Feedback)
                          </small>
                          {tour.guides.map((guide) => {
                            const gId = guide._id || guide;
                            const key = `${tour._id}_${gId}`;
                            const form = ratingForms[key] || {
                              rating: 5,
                              comment: "",
                            };

                            if (hasRatedGuide(tour._id, gId)) {
                              return (
                                <div key={gId} className="small text-success mb-1">
                                  Rated {guide.name || "Guide"} ✓
                                </div>
                              );
                            }

                            return (
                              <div key={gId} className="mb-2">
                                <div className="small mb-1">
                                  {guide.name || "Guide"}
                                </div>
                                <div className="d-flex gap-1 mb-1">
                                  <select
                                    className="form-select form-select-sm"
                                    style={{ width: "85px" }}
                                    value={form.rating}
                                    onChange={(e) =>
                                      setRatingForms((prev) => ({
                                        ...prev,
                                        [key]: { ...form, rating: e.target.value },
                                      }))
                                    }
                                  >
                                    {[5, 4, 3, 2, 1].map((n) => (
                                      <option key={n} value={n}>
                                        {n} ★
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="text"
                                    className="form-control form-control-sm"
                                    placeholder="Optional comment"
                                    value={form.comment}
                                    onChange={(e) =>
                                      setRatingForms((prev) => ({
                                        ...prev,
                                        [key]: { ...form, comment: e.target.value },
                                      }))
                                    }
                                  />
                                </div>
                                <button
                                  className="btn btn-outline-success btn-sm"
                                  onClick={() => handleRateGuide(tour._id, gId)}
                                >
                                  Submit Rating
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MyBookings;
