import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Formik, Field, ErrorMessage, Form } from "formik";
import * as Yup from "yup";
import Swal from "sweetalert2";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { toast } from "react-toastify";
import logoDark from "../../img/logo-dark.png";
import { useHrAuth } from "../../context/HrAuthContext";
import { getApiErrorMessage } from "../../config/apiConfig";

export default function Login() {
  const navigate = useNavigate();
  const { login, isAuthenticated } = useHrAuth();
  const [hide, setHide] = useState(false);

  useEffect(() => {
    document.title = "OMCA HR & Attendance Login";
    if (isAuthenticated) {
      navigate("/dashboard", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const validationSchema = Yup.object().shape({
    email: Yup.string().required("Email or Username is required"),
    password: Yup.string().required("Password is required"),
  });

  return (
    <div
      className="main-wrapper account-wrapper hospital-login"
      style={{ minHeight: "100vh" }}
    >
      <div className="account-page">
        <div className="account-center">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-md-10">
                <div className="account-box">
                  <div className="row">
                    <div className="col-md-6">
                      <div className="account-logo">
                        <a href="#top" onClick={(e) => e.preventDefault()}>
                          <img src={logoDark} alt="OMCA" />
                        </a>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <Formik
                        initialValues={{ email: "", password: "" }}
                        validationSchema={validationSchema}
                        onSubmit={async (values, { setSubmitting }) => {
                          try {
                            const permData = await login({
                              email: values.email.trim(),
                              username: values.email.trim(),
                              password: values.password,
                            });
                            await Swal.fire({
                              title: "Login successful",
                              text: `Welcome, ${permData?.name || "Team Member"}! (${permData?.hrRole || "Employee"})`,
                              icon: "success",
                              timer: 1400,
                              showConfirmButton: false,
                            });
                            navigate("/dashboard", { replace: true });
                          } catch (err) {
                            toast.error(
                              getApiErrorMessage(err, "Invalid credentials")
                            );
                          } finally {
                            setSubmitting(false);
                          }
                        }}
                      >
                        {({ isSubmitting }) => (
                          <Form className="form-signin">
                            <h3>HR & Attendance Login</h3>
                            <div className="form-group">
                              <label>Email / Username</label>
                              <div className="custom-form-control">
                                <Field
                                  className="input input-alt"
                                  placeholder="Enter your email or username"
                                  type="text"
                                  name="email"
                                  autoComplete="username"
                                />
                                <span className="input-border input-border-alt" />
                                <ErrorMessage
                                  name="email"
                                  component="div"
                                  className="formerrors"
                                />
                              </div>
                            </div>

                            <div
                              className="form-group password-field"
                              style={{ position: "relative" }}
                            >
                              <label>Password</label>
                              <div className="custom-form-control">
                                <Field
                                  type={hide ? "text" : "password"}
                                  className="input input-alt"
                                  placeholder="Enter your password"
                                  name="password"
                                  autoComplete="current-password"
                                />
                                <span className="input-border input-border-alt" />
                                <ErrorMessage
                                  name="password"
                                  component="div"
                                  className="formerrors"
                                />
                              </div>
                              <span
                                className="password-toggle-icon"
                                onClick={() => setHide((p) => !p)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    setHide((p) => !p);
                                  }
                                }}
                              >
                                {hide ? (
                                  <VisibilityIcon />
                                ) : (
                                  <VisibilityOffIcon />
                                )}
                              </span>
                            </div>

                            <div className="form-group login-btn-group mt-4">
                              <button
                                type="submit"
                                className="btn btn-primary account-btn"
                                disabled={isSubmitting}
                              >
                                {isSubmitting ? "Logging in..." : "Login"}
                              </button>
                            </div>
                          </Form>
                        )}
                      </Formik>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
