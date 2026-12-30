import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { apiURL, authHeaders, requestJson } from "../store/apiRequest";
import { refreshMe } from "../store/slices/authSlice";

const BecomeGuide = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const app = user?.guideApplication || { status: "none" };

  const [bio, setBio] = useState("");
  const [experience, setExperience] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    dispatch(refreshMe());
  }, [dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: "", text: "" });
    try {
      await requestJson(`${apiURL}/users/apply-trainee`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ bio, experience }),
      });
      setBio("");
      setExperience("");
      setFeedback({
        type: "success",
        text: "Your trainee application has been submitted for admin review.",
      });
      dispatch(refreshMe());
    } catch (err) {
      setFeedback({ type: "danger", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-4" style={{ maxWidth: "680px" }}>
      <h2 className="fw-bold mb-2">Become a Yatra Guide</h2>
      <p className="text-muted mb-4">
        New guides start as an admin-approved <strong>Trainee</strong>, shadow experienced guides on
        live tours, and are promoted to <strong>Guide</strong> by an Admin based on guide reviews.
      </p>

      {feedback.text && (
        <div className={`alert alert-${feedback.type}`} role="alert">
          {feedback.text}
        </div>
      )}

      {app.status === "pending" ? (
        <div className="card shadow-sm border-warning">
          <div className="card-body">
            <h5 className="card-title text-warning">Application Under Review</h5>
            <p className="mb-1">
              <strong>Bio:</strong> {app.bio}
            </p>
            <p className="mb-0">
              <strong>Experience:</strong> {app.experience}
            </p>
          </div>
        </div>
      ) : (
        <div className="card shadow-sm">
          <div className="card-body">
            {app.status === "rejected" && (
              <div className="alert alert-danger small">
                Your previous application was not approved
                {app.reviewNote ? `: ${app.reviewNote}` : "."} You may update your details and apply
                again.
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">Short Bio</label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Tell us about yourself, languages spoken, and regions you know well..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label">Tour / Outdoor Experience</label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Describe any trekking, hospitality, first-aid, or group leadership experience..."
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary w-100" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Trainee Application"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BecomeGuide;
