import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchBookings,
  cancelBooking,
  updateBooking,
} from "../store/slices/bookingSlice";
import styles from "./BookingDetails.module.css";
import EditBookingModal from "./EditBookingModal";

const BookingDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const { bookings, loading, error } = useSelector((state) => state.booking);

  useEffect(() => {
    dispatch(fetchBookings());
  }, [dispatch]);

  const booking = bookings.find((b) => b._id === id);

  if (loading) {
    return <h2 className="text-center text-primary mt-5">Loading booking…</h2>;
  }

  if (error) {
    return (
      <h2 className="text-center text-danger mt-5">
        Error loading booking: {error}
      </h2>
    );
  }

  if (!booking) {
    return <h2 className="text-center text-danger mt-5">Booking not found</h2>;
  }

  const handleCancel = () => {
    if (!window.confirm("Are you sure you want to cancel this booking?"))
      return;

    dispatch(cancelBooking({ bookingId: id })).then((action) => {
      if (action.type === "booking/cancelBooking/fulfilled") {
        alert("Booking cancelled successfully.");
        navigate("/bookings");
      } else {
        alert(action.payload || "Failed to cancel booking.");
      }
    });
  };

  return (
    <main className={`container py-4 ${styles.bookingDetails}`}>
      <span className={styles.eyebrow}>Your Yatra</span>
      <h1>Booking details</h1>
      <section className={styles.bookingCard}>
        <div className={styles.bookingHeader}>
          <div>
            <span className={styles.bookingLabel}>Booked tour</span>
            <h2>{booking.tour.name}</h2>
          </div>
          <span className={styles.dateBadge}>{new Date(booking.startDate).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</span>
        </div>
        <div className={styles.passengersHeading}>
          <h3>Passengers</h3>
          <span>{booking.passengers.length} {booking.passengers.length === 1 ? "traveler" : "travelers"}</span>
        </div>
        <ul className={styles.passengerList}>
          {booking.passengers.map((p) => (
            <li key={p._id}>
              <span className={styles.passengerAvatar}>{p.name?.trim()?.charAt(0)?.toUpperCase() || "Y"}</span>
              <span><strong>{p.name}</strong><small>{p.age} years old · {p.gender}</small></span>
            </li>
          ))}
        </ul>
        <div className={styles.actions}>
          <button className="btn btn-primary" onClick={() => setIsEditModalOpen(true)}>
            Edit passengers
          </button>
          <button className="btn btn-outline-danger" onClick={handleCancel}>
            Cancel booking
          </button>
        </div>
      </section>

      {isEditModalOpen && (
        <EditBookingModal
          booking={booking}
          onClose={() => setIsEditModalOpen(false)}
          onUpdate={(passengersToAdd, passengersToDelete) => {
            dispatch(
              updateBooking({
                bookingId: id,
                passengersToAdd,
                passengersToDelete,
              })
            ).then((action) => {
              if (action.type === "booking/updateBooking/fulfilled") {
                alert("Passengers updated!");
                setIsEditModalOpen(false);
              } else {
                alert(action.payload || "Update failed.");
              }
            });
          }}
        />
      )}
    </main>
  );
};

export default BookingDetails;
