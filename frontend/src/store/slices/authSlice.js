import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { resetBookingState } from "./bookingSlice";
import { resetTourState } from "./tourSlice";
import { authHeaders, friendlyAuthError, requestJson } from "../apiRequest";

const apiURL = import.meta.env.VITE_BACKEND_URL;

const saveToLocalStorage = (user, token) => {
  localStorage.setItem("user", JSON.stringify(user));
  if (token) localStorage.setItem("token", token);
};

const clearLocalStorage = () => {
  localStorage.removeItem("user");
  localStorage.removeItem("token");
};

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (formData, { rejectWithValue }) => {
    try {
      const data = await requestJson(apiURL + "/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (data.status !== "success") {
        return rejectWithValue(data.message || "Login failed");
      }

      saveToLocalStorage(data.user, data.token);
      return { user: data.user, token: data.token };
    } catch (err) {
      return rejectWithValue(friendlyAuthError(err, "Login failed. Please try again."));
    }
  }
);

export const signupUser = createAsyncThunk(
  "auth/signupUser",
  async (formData, { rejectWithValue }) => {
    try {
      const data = await requestJson(apiURL + "/users/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          passwordConfirm: formData.confPassword,
        }),
      });

      if (data.status !== "success") {
        return rejectWithValue(data.message || "Signup failed");
      }

      return "Signup successful";
    } catch (err) {
      return rejectWithValue(friendlyAuthError(err, "Signup failed. Please try again."));
    }
  }
);

export const refreshMe = createAsyncThunk(
  "auth/refreshMe",
  async (_, { rejectWithValue }) => {
    try {
      const data = await requestJson(apiURL + "/users/me", {
        headers: authHeaders(false),
      });
      if (data?.data?.user) {
        saveToLocalStorage(data.data.user);
        return data.data.user;
      }
      return rejectWithValue("Could not refresh profile");
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const logoutAndReset = () => (dispatch) => {
  clearLocalStorage();
  dispatch(logoutUser());
  dispatch(resetBookingState());
  dispatch(resetTourState());
};

const initialState = {
  user: JSON.parse(localStorage.getItem("user")) || null,
  token: localStorage.getItem("token") || null,
  isLoggedIn: !!localStorage.getItem("token"),
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
    },
    logoutUser: (state) => {
      state.user = null;
      state.token = null;
      state.isLoggedIn = false;
      clearLocalStorage();
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isLoggedIn = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(signupUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(signupUser.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(signupUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(refreshMe.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const { logoutUser, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
