import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { apiURL, authHeaders, requestJson } from "../store/apiRequest";
import { refreshMe } from "../store/slices/authSlice";

const Profile = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [form, setForm] = useState({ name: "", email: "", photo: "" });
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    dispatch(refreshMe());
  }, [dispatch]);

  useEffect(() => {
    setForm({ name: user?.name || "", email: user?.email || "", photo: user?.photo || "" });
  }, [user]);

  const onChange = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await requestJson(`${apiURL}/users/updateData`, {
        method: "PATCH",
        headers: authHeaders(true),
        body: JSON.stringify(form),
      });
      await dispatch(refreshMe()).unwrap();
      setFeedback({ type: "success", message: "Your profile has been updated." });
    } catch (error) {
      setFeedback({ type: "danger", message: error.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="container py-4" style={{ maxWidth: 760 }}>
      <h1 className="h2 fw-bold mb-1">My profile</h1>
      <p className="text-muted mb-4">Manage your account details and view your Yatra role.</p>
      {feedback && <div className={`alert alert-${feedback.type}`} role="status">{feedback.message}</div>}
      <div className="card shadow-sm">
        <div className="card-body p-4">
          <div className="d-flex align-items-center gap-3 mb-4">
            {form.photo ? (
              <img src={form.photo} alt="Profile" className="rounded-circle" style={{ width: 72, height: 72, objectFit: "cover" }} />
            ) : (
              <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold fs-3" style={{ width: 72, height: 72 }} aria-label="Profile initials">
                {(form.name || "Y").trim().charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div className="fw-semibold">{user?.name}</div>
              <span className="badge bg-secondary text-uppercase">{user?.role || "user"}</span>
            </div>
          </div>
          <form onSubmit={onSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="profile-name">Name</label>
              <input id="profile-name" className="form-control" name="name" value={form.name} onChange={onChange} required />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="profile-email">Email</label>
              <input id="profile-email" className="form-control" type="email" name="email" value={form.email} onChange={onChange} required />
            </div>
            <div className="mb-4">
              <label className="form-label" htmlFor="profile-photo">Profile photo URL <span className="text-muted">(optional)</span></label>
              <input id="profile-photo" className="form-control" type="url" name="photo" value={form.photo} onChange={onChange} placeholder="https://…" />
            </div>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save profile"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
};

export default Profile;
