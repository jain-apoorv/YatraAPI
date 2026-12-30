import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { getHomeRouteForRole } from "../store/apiRequest";

const RoleRoute = ({ allowedRoles = [], children }) => {
  const { isLoggedIn, user } = useSelector((state) => state.auth);

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return <Navigate to={getHomeRouteForRole(user?.role)} replace />;
  }

  return children;
};

export default RoleRoute;
