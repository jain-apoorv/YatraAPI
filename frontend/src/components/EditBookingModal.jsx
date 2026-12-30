import { useState } from "react";
import { FaPlus, FaTimes, FaTrash, FaUndo, FaUser } from "react-icons/fa";
import styles from "./EditBookingModal.module.css";

const EditBookingModal = ({ booking, onClose, onUpdate }) => {
  const [newPassengers, setNewPassengers] = useState([]);
  const [passengersToDelete, setPassengersToDelete] = useState([]);

  const toggleDelete = (id) => {
    setPassengersToDelete((prev) =>
      prev.includes(id) ? prev.filter((pid) => pid !== id) : [...prev, id]
    );
  };

  const handleNewChange = (index, field, value) => {
    setNewPassengers((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const addNew = () => {
    setNewPassengers((prev) => [
      ...prev,
      { name: "", age: "", gender: "Male" },
    ]);
  };

  const removeNew = (i) => {
    setNewPassengers((prev) => prev.filter((_, idx) => idx !== i));
  };

  const handleSubmit = () => {
    // Filter out any new passengers with empty fields
    const validNew = newPassengers.filter((p) => p.name && p.age && p.gender);
    onUpdate(validNew, passengersToDelete);
    onClose();
  };

  return (
    <div className={styles.modalOverlay} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="edit-passengers-title">
        <header className={styles.modalHeader}>
          <div className={styles.headingIcon}><FaUser aria-hidden="true" /></div>
          <div>
            <span className={styles.eyebrow}>Booking updates</span>
            <h2 id="edit-passengers-title">Edit passengers</h2>
            <p>Update who is travelling on {booking.tour?.name || "this tour"}.</p>
          </div>
          <button className={styles.closeButton} type="button" onClick={onClose} aria-label="Close passenger editor">
            <FaTimes aria-hidden="true" />
          </button>
        </header>

        <div className={styles.modalBody}>
          <div className={styles.sectionHeading}>
            <h3>Current passengers</h3>
            <span>{booking.passengers.length} total</span>
          </div>
          <ul className={styles.passengerList}>
          {booking.passengers.map((p) => (
            <li
              key={p._id}
              className={`${styles.passengerRow} ${passengersToDelete.includes(p._id) ? styles.markedForRemoval : ""}`}
            >
              <span className={styles.passengerAvatar}>{p.name?.trim()?.charAt(0)?.toUpperCase() || "Y"}</span>
              <span className={styles.passengerInfo}><strong>{p.name}</strong><small>{p.age} years old · {p.gender}</small></span>
              <button
                type="button"
                className={`btn btn-sm ${
                  passengersToDelete.includes(p._id)
                    ? styles.undoButton
                    : styles.removeButton
                }`}
                onClick={() => toggleDelete(p._id)}
              >
                {passengersToDelete.includes(p._id) ? <><FaUndo aria-hidden="true" /> Undo</> : <><FaTrash aria-hidden="true" /> Remove</>}
              </button>
            </li>
          ))}
          </ul>

          <div className={styles.sectionHeading}>
            <h3>Add passengers</h3>
            <button className={styles.addButton} type="button" onClick={addNew}>
              <FaPlus aria-hidden="true" /> Add passenger
            </button>
          </div>
          {newPassengers.length === 0 && <p className={styles.emptyHint}>No new passengers to add. Use the button above to add someone.</p>}
          {newPassengers.map((p, i) => (
            <div key={i} className={styles.newPassengerRow}>
            <div>
              <label htmlFor={`new-passenger-name-${i}`}>Name</label>
              <input
                id={`new-passenger-name-${i}`}
                type="text"
                className="form-control"
                placeholder="Name"
                value={p.name}
                onChange={(e) => handleNewChange(i, "name", e.target.value)}
              />
            </div>
            <div>
              <label htmlFor={`new-passenger-age-${i}`}>Age</label>
              <input
                id={`new-passenger-age-${i}`}
                type="number"
                min="1"
                className="form-control"
                placeholder="Age"
                value={p.age}
                onChange={(e) => handleNewChange(i, "age", e.target.value)}
              />
            </div>
            <div>
              <label htmlFor={`new-passenger-gender-${i}`}>Gender</label>
              <select
                id={`new-passenger-gender-${i}`}
                className="form-select"
                value={p.gender}
                onChange={(e) => handleNewChange(i, "gender", e.target.value)}
              >
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <button
                className={styles.removeDraftButton}
                type="button"
                onClick={() => removeNew(i)}
                aria-label={`Remove new passenger ${i + 1}`}
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
        </div>

        <footer className={styles.modalFooter}>
          <button className="btn btn-outline-secondary" type="button" onClick={onClose}>Keep booking</button>
          <button className="btn btn-primary" type="button" onClick={handleSubmit}>Save changes</button>
        </footer>
      </section>
    </div>
  );
};

export default EditBookingModal;
