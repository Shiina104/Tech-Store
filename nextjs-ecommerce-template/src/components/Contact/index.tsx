"use client";
import React, { useEffect, useState } from "react";
import Breadcrumb from "../Common/Breadcrumb";
import { fetchPublicBranches, sendContactMessage, Branch } from "@/services/branch.api";
import { getStoredUser } from "@/services/auth.api";

type FormState = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
};

type FieldErrors = Partial<Record<keyof FormState | "branch_id", string>>;

const PhoneIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path fillRule="evenodd" clipRule="evenodd" d="M4.59146 4.03966C6.13153 2.4996 8.73041 2.61667 9.80274 4.53812L10.3977 5.60414C11.0979 6.85889 10.7995 8.44205 9.77441 9.47969C9.76075 9.49839 9.6884 9.60375 9.67938 9.78783C9.66788 10.0228 9.75133 10.5662 10.5932 11.4081C11.4348 12.2497 11.9781 12.3333 12.2132 12.3219C12.3974 12.3129 12.5029 12.2405 12.5216 12.2269C13.5592 11.2018 15.1424 10.9034 16.3971 11.6036L17.4632 12.1985C19.3846 13.2709 19.5017 15.8698 17.9616 17.4098C17.1378 18.2336 16.0425 18.9655 14.7553 19.0143C12.8478 19.0867 9.6805 18.594 6.54387 15.4574C3.40724 12.3208 2.91463 9.15348 2.98694 7.24596C3.03574 5.95877 3.76769 4.86343 4.59146 4.03966Z" fill="#3C50E0" />
  </svg>
);

const LocationIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path fillRule="evenodd" clipRule="evenodd" d="M3.89453 7.80506C3.89453 4.08157 7.12254 1.14581 10.9987 1.14581C14.8749 1.14581 18.1029 4.08157 18.1029 7.80506C18.1029 11.2986 15.9369 15.4 12.4423 16.8934C11.5248 17.2855 10.4726 17.2855 9.55514 16.8934C6.06051 15.4 3.89453 11.2986 3.89453 7.80506ZM10.9987 5.72915C9.60648 5.72915 8.47786 6.85776 8.47786 8.24998C8.47786 9.6422 9.60648 10.7708 10.9987 10.7708C12.3909 10.7708 13.5195 9.6422 13.5195 8.24998C13.5195 6.85776 12.3909 5.72915 10.9987 5.72915Z" fill="#3C50E0" />
  </svg>
);

const ClockIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path fillRule="evenodd" clipRule="evenodd" d="M11 2.0625C6.06294 2.0625 2.0625 6.06294 2.0625 11C2.0625 15.9371 6.06294 19.9375 11 19.9375C15.9371 19.9375 19.9375 15.9371 19.9375 11C19.9375 6.06294 15.9371 2.0625 11 2.0625ZM11.6875 6.875C11.6875 6.49531 11.3797 6.1875 11 6.1875C10.6203 6.1875 10.3125 6.49531 10.3125 6.875V11.6875C10.3125 11.8699 10.385 12.0447 10.5139 12.1736L13.2014 14.8611C13.4699 15.1296 13.9051 15.1296 14.1736 14.8611C14.4421 14.5926 14.4421 14.1574 14.1736 13.8889L11.6875 11.4028V6.875Z" fill="#3C50E0" />
  </svg>
);

const EmailIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path fillRule="evenodd" clipRule="evenodd" d="M9.11365 2.97913H12.8837C14.5684 2.97911 15.9027 2.9791 16.947 3.1195C18.0217 3.26399 18.8916 3.56843 19.5776 4.25443C20.2636 4.94043 20.568 5.8103 20.7125 6.88502C20.8529 7.9293 20.8529 9.26363 20.8529 10.9482V11.0517C20.8529 12.7363 20.8529 14.0706 20.7125 15.1149C20.568 16.1896 20.2636 17.0595 19.5776 17.7455C18.8916 18.4315 18.0217 18.7359 16.947 18.8804C15.9027 19.0208 14.5684 19.0208 12.8837 19.0208H9.11366C7.42904 19.0208 6.09471 19.0208 5.05043 18.8804C3.97571 18.7359 3.10584 18.4315 2.41984 17.7455C1.73384 17.0595 1.4294 16.1896 1.28491 15.1149C1.14451 14.0706 1.14452 12.7363 1.14453 11.0517V10.9482C1.14452 9.26363 1.14451 7.9293 1.28491 6.88502C1.4294 5.8103 1.73384 4.94043 2.41984 4.25443C3.10584 3.56843 3.97571 3.26399 5.05043 3.1195C6.09471 2.9791 7.42904 2.97911 9.11365 2.97913ZM4.97055 6.89317C5.21362 6.60148 5.64713 6.56207 5.93883 6.80514L9.86807 9.98258C10.3533 10.2947 10.6824 10.3994 10.9987 10.3994C11.315 10.3994 11.6441 10.2947 12.1293 9.98258C12.6306 9.66017 13.2244 9.16697 14.0796 8.4543L16.9388 7.86145C16.9388 7.86145 17.2699 7.18486 17.0269 6.89317C16.7838 6.60148 16.3503 6.56207 16.0586 6.80514L14.0796 8.4543C13.2244 9.16697 12.6306 9.66017 12.1293 9.98258C11.6441 10.2947 11.315 10.3994 10.9987 10.3994C10.6824 10.3994 10.3533 10.2947 9.86807 9.98258C9.36678 9.66017 8.77303 9.16697 7.91781 8.4543L5.93883 6.80514C5.64713 6.56207 5.21362 6.60148 4.97055 6.89317Z" fill="#3C50E0" />
  </svg>
);

const inputCls =
  "rounded-md border border-gray-3 bg-gray-1 placeholder:text-dark-5 w-full py-2.5 px-5 outline-none duration-200 focus:border-transparent focus:shadow-input focus:ring-2 focus:ring-blue/20";
const errorCls = "mt-1 text-xs text-red";

const Contact = () => {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [loadingBranches, setLoadingBranches] = useState(true);

  const [form, setForm] = useState<FormState>({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [isFromAccount, setIsFromAccount] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    // Pre-fill from logged-in user account if available
    const user = getStoredUser();
    if (user) {
      setForm((prev) => ({
        ...prev,
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        email: user.email || "",
        phone: user.phone || "",
      }));
      setIsFromAccount(true);
    }

    fetchPublicBranches()
      .then((data) => {
        setBranches(data);
        if (data.length > 0) setSelectedBranch(data[0]);
      })
      .catch(() => {})
      .finally(() => setLoadingBranches(false));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleBranchChange = (id: number) => {
    const branch = branches.find((b) => b.id === id) ?? null;
    setSelectedBranch(branch);
    setFieldErrors((prev) => ({ ...prev, branch_id: undefined }));
    setSuccessMsg("");
    setServerError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg("");
    setServerError("");

    if (!selectedBranch) {
      setFieldErrors({ branch_id: "Vui lòng chọn chi nhánh." });
      return;
    }

    setSubmitting(true);
    try {
      await sendContactMessage({
        branch_id: selectedBranch.id,
        ...form,
      });
      setSuccessMsg("Tin nhắn đã được gửi thành công! Chúng tôi sẽ phản hồi sớm nhất.");
      setForm({ first_name: "", last_name: "", email: "", phone: "", subject: "", message: "" });
    } catch (err: unknown) {
      const e = err as { response?: { data?: { errors?: FieldErrors; error?: string } } };
      if (e?.response?.data?.errors) {
        setFieldErrors(e.response.data.errors);
      } else {
        setServerError(e?.response?.data?.error ?? "Gửi thất bại. Vui lòng thử lại.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Breadcrumb title={"Liên hệ"} pages={["Liên hệ"]} />

      <section className="overflow-hidden py-20 bg-gray-2">
        <div className="max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0">
          <div className="flex flex-col xl:flex-row gap-7.5">
            {/* ── Left: branch info ─────────────────────────────── */}
            <div className="xl:max-w-[370px] w-full bg-white rounded-xl shadow-1 flex flex-col">
              <div className="py-5 px-4 sm:px-7.5 border-b border-gray-3">
                <p className="font-medium text-xl text-dark">Thông tin chi nhánh</p>
              </div>

              <div className="p-4 sm:p-7.5 flex flex-col gap-3 flex-1">
                {/* Branch selector */}
                {loadingBranches ? (
                  <div className="text-sm text-dark-5 animate-pulse">Đang tải chi nhánh...</div>
                ) : branches.length === 0 ? (
                  <div className="text-sm text-dark-5">Không có chi nhánh nào.</div>
                ) : (
                  <>
                    <div className="flex flex-col gap-2 mb-4">
                      {branches.map((branch) => (
                        <button
                          key={branch.id}
                          type="button"
                          onClick={() => handleBranchChange(branch.id)}
                          className={`w-full text-left px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                            selectedBranch?.id === branch.id
                              ? "border-blue bg-blue/5 text-blue"
                              : "border-gray-3 text-dark hover:border-blue/50"
                          }`}
                        >
                          {branch.name}
                        </button>
                      ))}
                    </div>

                    {selectedBranch && (
                      <div className="flex flex-col gap-4 pt-2 border-t border-gray-3">
                        <p className="flex items-start gap-3 text-sm text-dark">
                          <span className="mt-0.5 shrink-0"><LocationIcon /></span>
                          <span>{selectedBranch.address}</span>
                        </p>

                        <p className="flex items-center gap-3 text-sm text-dark">
                          <PhoneIcon />
                          <span>{selectedBranch.phone}</span>
                        </p>

                        {selectedBranch.email && (
                          <p className="flex items-center gap-3 text-sm text-dark">
                            <EmailIcon />
                            <a href={`mailto:${selectedBranch.email}`} className="hover:text-blue duration-200 break-all">
                              {selectedBranch.email}
                            </a>
                          </p>
                        )}

                        {selectedBranch.opening_hours && (
                          <p className="flex items-center gap-3 text-sm text-dark">
                            <ClockIcon />
                            <span>{selectedBranch.opening_hours}</span>
                          </p>
                        )}

                        {!selectedBranch.email && (
                          <p className="text-xs text-dark-5 italic">Chi nhánh này chưa có email liên hệ.</p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* ── Right: form ───────────────────────────────────── */}
            <div className="xl:max-w-[770px] w-full bg-white rounded-xl shadow-1 p-4 sm:p-7.5 xl:p-10">
              <h2 className="font-semibold text-lg text-dark mb-6">Gửi tin nhắn đến chi nhánh</h2>

              {successMsg && (
                <div className="mb-5 px-4 py-3 rounded-lg bg-green/10 text-green text-sm font-medium">
                  ✓ {successMsg}
                </div>
              )}
              {serverError && (
                <div className="mb-5 px-4 py-3 rounded-lg bg-red/10 text-red text-sm">
                  {serverError}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                {/* Branch selector (mobile-friendly select, mirrors left panel) */}
                <div className="mb-5">
                  <label htmlFor="branch" className="block mb-2.5 text-sm font-medium text-dark">
                    Chi nhánh <span className="text-red">*</span>
                  </label>
                  <select
                    id="branch"
                    value={selectedBranch?.id ?? ""}
                    onChange={(e) => handleBranchChange(Number(e.target.value))}
                    className={inputCls}
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                  {fieldErrors.branch_id && <p className={errorCls}>{fieldErrors.branch_id}</p>}
                </div>

                <div className="flex flex-col lg:flex-row gap-5 sm:gap-8 mb-5">
                  <div className="w-full">
                    <label htmlFor="first_name" className="block mb-2.5">
                      Họ <span className="text-red">*</span>
                    </label>
                    <input type="text" name="first_name" id="first_name" value={form.first_name}
                      onChange={handleChange} placeholder="Nguyễn" className={inputCls} />
                    {fieldErrors.first_name && <p className={errorCls}>{fieldErrors.first_name}</p>}
                  </div>

                  <div className="w-full">
                    <label htmlFor="last_name" className="block mb-2.5">
                      Tên <span className="text-red">*</span>
                    </label>
                    <input type="text" name="last_name" id="last_name" value={form.last_name}
                      onChange={handleChange} placeholder="Văn A" className={inputCls} />
                    {fieldErrors.last_name && <p className={errorCls}>{fieldErrors.last_name}</p>}
                  </div>
                </div>

                <div className="flex flex-col lg:flex-row gap-5 sm:gap-8 mb-5">
                  <div className="w-full">
                    <label htmlFor="email" className="block mb-2.5">
                      Email <span className="text-red">*</span>
                      {isFromAccount && (
                        <span className="ml-2 text-xs font-normal text-blue bg-blue/8 px-2 py-0.5 rounded-full">
                          từ tài khoản
                        </span>
                      )}
                    </label>
                    <input type="email" name="email" id="email" value={form.email}
                      onChange={handleChange} placeholder="email@example.com" className={inputCls} />
                    {fieldErrors.email && <p className={errorCls}>{fieldErrors.email}</p>}
                    {isFromAccount && (
                      <p className="mt-1 text-xs text-dark-5">
                        Chi nhánh sẽ reply trực tiếp về email này.
                      </p>
                    )}
                  </div>

                  <div className="w-full">
                    <label htmlFor="phone" className="block mb-2.5">Số điện thoại</label>
                    <input type="text" name="phone" id="phone" value={form.phone}
                      onChange={handleChange} placeholder="0123 456 789" className={inputCls} />
                  </div>
                </div>

                <div className="mb-5">
                  <label htmlFor="subject" className="block mb-2.5">Tiêu đề</label>
                  <input type="text" name="subject" id="subject" value={form.subject}
                    onChange={handleChange} placeholder="Nhập tiêu đề" className={inputCls} />
                </div>

                <div className="mb-7.5">
                  <label htmlFor="message" className="block mb-2.5">
                    Nội dung <span className="text-red">*</span>
                  </label>
                  <textarea name="message" id="message" rows={5} value={form.message}
                    onChange={handleChange} placeholder="Nhập nội dung tin nhắn..."
                    className={inputCls} />
                  {fieldErrors.message && <p className={errorCls}>{fieldErrors.message}</p>}
                </div>

                <button
                  type="submit"
                  disabled={submitting || !selectedBranch?.email}
                  className="inline-flex font-medium text-white bg-blue py-3 px-7 rounded-md ease-out duration-200 hover:bg-blue-dark disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? "Đang gửi..." : "Gửi tin nhắn"}
                </button>
                {selectedBranch && !selectedBranch.email && (
                  <p className="mt-3 text-xs text-dark-5">Chi nhánh này chưa có email — không thể gửi.</p>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Contact;