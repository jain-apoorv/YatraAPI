import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { createBooking } from "../store/slices/bookingSlice";
import { fetchTourById } from "../store/slices/tourSlice";
import { FaTimes } from "react-icons/fa";
import { apiURL, authHeaders, requestJson } from "../store/apiRequest";
import styles from "./BookingSidebar.module.css";

const BookingSidebar = ({ tour, onClose }) => {
  const dispatch = useDispatch();

  const [startDate, setStartDate] = useState("");
  const [passengers, setPassengers] = useState([]);
  const [passengerInput, setPassengerInput] = useState({
    name: "",
    age: "",
    gender: "",
  });
  const [showSummary, setShowSummary] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passengerError, setPassengerError] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [existingBooking, setExistingBooking] = useState(null);
  const [checkingExisting, setCheckingExisting] = useState(false);
  const [existingBookingError, setExistingBookingError] = useState("");
  const dateCheckId = useRef(0);

  const handleStartDateChange = async (value) => {
    setStartDate(value);
    setExistingBooking(null);
    setPassengers([]);
    setExistingBookingError("");
    const currentCheck = ++dateCheckId.current;
    if (!value) {
      setCheckingExisting(false);
      return;
    }

    setCheckingExisting(true);
    try {
      const response = await requestJson(`${apiURL}/bookings`, {
        headers: authHeaders(false),
      });
      if (currentCheck !== dateCheckId.current) return;
      const pickedDate = new Date(value).toISOString();
      const match = (response?.data?.bookings || []).find((booking) => {
        const bookedTourId = booking.tour?._id || booking.tour;
        return bookedTourId === tour._id && new Date(booking.startDate).toISOString() === pickedDate;
      });
      if (match) {
        setExistingBooking(match);
        setPassengers(match.passengers || []);
      }
    } catch (error) {
      if (currentCheck === dateCheckId.current) {
        setExistingBookingError(`Could not check your existing bookings: ${error.message}`);
      }
    } finally {
      if (currentCheck === dateCheckId.current) setCheckingExisting(false);
    }
  };

  const handleAddPassenger = () => {
    const { name, age, gender } = passengerInput;
    if (!name.trim() || !age || !gender) {
      setPassengerError("Please add a name, age, and gender before adding this passenger.");
      return;
    }
    setPassengerError("");
    setPassengers((prev) => [...prev, { ...passengerInput }]);
    setPassengerInput({ name: "", age: "", gender: "" });
  };

  const handleRemovePassenger = (idx) => {
    setPassengers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleConfirmBooking = async () => {
    setLoading(true);
    setBookingError("");
    try {
      const booking = await dispatch(
        createBooking({
          tourId: tour._id,
          startDate,
          passengers,
        })
      ).unwrap();
      setBookingSuccess(booking);
    } catch (err) {
      setBookingError(err || "Booking failed. Please try again.");
      dispatch(fetchTourById(tour._id));
    } finally {
      setLoading(false);
    }
  };

  const estimatedTotal = passengers.length * tour.price;

  return (
    <>
      <div className={styles.overlay}>
        <div className={`${styles.sidebar} shadow`}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h4 className="m-0">Book “{tour.name}”</h4>
            <button
              type="button"
              className={styles.closeButton}
              aria-label="Close"
              onClick={onClose}
              disabled={loading}
            >
              <FaTimes aria-hidden="true" />
            </button>
          </div>

          {/* Start Date */}
          <label>Start Date</label>
          <select
            className="form-select"
            value={startDate}
            onChange={(e) => handleStartDateChange(e.target.value)}
            disabled={loading}
          >
            <option value="">Select a date…</option>
            {tour.startDates.map((date, i) => (
              <option key={date} value={date}>
                {new Date(date).toDateString()} — {tour.spotsLeftPerDate[i]}{" "}
                spots
              </option>
            ))}
          </select>

          {checkingExisting && <p className={styles.bookingLookup} role="status">Checking your bookings for this date…</p>}
          {existingBookingError && <div className={styles.inlineError} role="alert">{existingBookingError}</div>}
          {existingBooking && (
            <div className={styles.existingBookingNotice} role="status">
              <span className={styles.bookingCheck} aria-hidden="true">✓</span>
              <div className={styles.existingBookingText}>
                <strong>Already booked</strong>
                <span>{passengers.length} {passengers.length === 1 ? "traveler" : "travelers"} · ${Number(existingBooking.price || 0).toLocaleString()}</span>
              </div>
              <Link to={`/bookings/${existingBooking._id}`} className={styles.manageBookingLink}>Manage</Link>
            </div>
          )}

          {/* Existing Passengers */}
          <h5>{existingBooking ? "Travelers on this booking" : "Passengers"}</h5>
          <div className={styles["passenger-list"]}>
            {passengers.length === 0 && (
              <p className="text-muted">No passengers added yet.</p>
            )}
            {passengers.map((p, i) => (
              <div
                key={i}
                className="d-flex justify-content-between align-items-center mb-2"
              >
                <span className={styles.passengerSummary}>
                  <span className={styles.passengerInitial}>{p.name?.trim()?.charAt(0)?.toUpperCase() || "Y"}</span>
                  <span><strong>{p.name}</strong><small>{p.age} years old · {p.gender}</small></span>
                </span>
                {!existingBooking && <button
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => handleRemovePassenger(i)}
                  disabled={loading}
                >
                  Remove
                </button>}
              </div>
            ))}
          </div>

          {/* Add Passenger */}
          {!existingBooking && <div className={styles["add-passenger"]}>
            <h5>Add Passenger</h5>
            <div className="row g-2">
              <div className="col-12 col-md-6">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Name"
                  value={passengerInput.name}
                  onChange={(e) =>
                    setPassengerInput((p) => ({ ...p, name: e.target.value }))
                  }
                  disabled={loading}
                />
              </div>
              {passengerError && <p className={styles.inlineError} role="alert">{passengerError}</p>}
              <div className="col-6 col-md-3">
                <input
                  type="number"
                  className="form-control"
                  placeholder="Age"
                  value={passengerInput.age}
                  onChange={(e) =>
                    setPassengerInput((p) => ({ ...p, age: e.target.value }))
                  }
                  disabled={loading}
                />
              </div>
              <div className="col-6 col-md-3">
                <select
                  className="form-select"
                  value={passengerInput.gender}
                  onChange={(e) =>
                    setPassengerInput((p) => ({ ...p, gender: e.target.value }))
                  }
                  disabled={loading}
                >
                  <option value="">Gender</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="col-12 d-grid">
                <button
                  type="button"
                  className="btn btn-success"
                  onClick={handleAddPassenger}
                  disabled={loading}
                >
                  + Add
                </button>
              </div>
            </div>
          </div>}

          {!existingBooking && <div className="d-flex justify-content-between align-items-center mt-3">
            <strong>Estimated Total:</strong>
            <span>${estimatedTotal.toLocaleString()}</span>
          </div>}

          {/* Book Now */}
          {!existingBooking && <button
            type="button"
            className="btn btn-primary w-100"
            onClick={() => setShowSummary(true)}
            disabled={!startDate || passengers.length === 0 || loading || checkingExisting || Boolean(existingBooking)}
          >
            {checkingExisting ? "Checking…" : loading ? "Processing…" : "Review booking"}
          </button>}
        </div>
      </div>

      {/* Summary Modal */}
      {showSummary && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            {bookingSuccess ? (
              <div className={styles.successState}>
                <span className={styles.successIcon} aria-hidden="true">✓</span>
                <span className={styles.successEyebrow}>You’re all set</span>
                <h2>Booking confirmed</h2>
                <p>Your place on <strong>{tour.name}</strong> is booked for {new Date(startDate).toDateString()}.</p>
                <div className={styles.successActions}>
                  <Link className="btn btn-primary" to={`/bookings/${bookingSuccess._id}`}>View booking</Link>
                  <button className="btn btn-outline-secondary" onClick={onClose}>Done</button>
                </div>
              </div>
            ) : (
            <>
            <span className={styles.summaryEyebrow}>One last check</span>
            <h2>Review your booking</h2>
            {bookingError && (
              <div className={styles.inlineError} role="alert">
                <p>{bookingError}</p>
                {bookingError.includes("My Bookings") && <Link to="/bookings">Open My Bookings</Link>}
              </div>
            )}
            <p>
              <strong>Date:</strong> {new Date(startDate).toDateString()}
            </p>
            <h6>Passengers:</h6>
            <ul className="list-group mb-3">
              {passengers.map((p, i) => (
                <li key={i} className="list-group-item">
                  {p.name} ({p.age}, {p.gender})
                </li>
              ))}
            </ul>
            <div className="d-flex justify-content-between align-items-center mt-3">
              <strong>Estimated Total:</strong>
              <span>${estimatedTotal.toLocaleString()}</span>
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button
                className="btn btn-outline-secondary"
                onClick={() => setShowSummary(false)}
                disabled={loading}
              >
                Back to passengers
              </button>
              <button
                className="btn btn-primary"
                onClick={handleConfirmBooking}
                disabled={loading}
              >
                {loading ? "Confirming…" : "Confirm booking"}
              </button>
            </div>
            </>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default BookingSidebar;
