import { useEffect, useRef, useState } from 'react';
import './LearnerProfileSetup.css';
import SearchableSelect from '../common/SearchableSelect';
import { ALL_COUNTRIES, mergeCountries } from '../common/countries';
import {
  createProfile,
  updateProfile,
  getProfile,
  getSpecializations,
  getCareerRoles,
  unwrapApiData,
  getCountries,
  getUniversitiesByCountry,
} from '../../api';
import { buildProfilePayload } from '../../utils/payloadMapping';
import { useI18n } from "../../i18n/useI18n";
import { L } from "../../i18n/useUiText";
import { asText, localizedField } from "../../i18n/localizedField";

// Fallback lists below are used only if the reference endpoints are
// unreachable. "Other" always lets someone type their own value.

const FALLBACK_SPECIALIZATIONS = [
  'Computer Science',
  'Software Engineering',
  'Information Technology',
  'Business Administration',
  'Marketing',
  'Finance',
  'Accounting',
  'Civil Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Graphic Design',
  'Law',
  'Medicine',
  'Pharmacy',
  'Other',
];

// Fallback country list - used only if GET /api/v1/reference/countries is
// unreachable, so the Country field (and the University-by-country
// filtering it drives) is always visible instead of silently disappearing
// when the backend isn't reachable yet.
const FALLBACK_COUNTRIES = ALL_COUNTRIES;

// GET /api/v1/reference/{universities,specializations,countries} (see
// api.js) return shapes aren't confirmed with the backend yet - this
// accepts either a plain array of strings or an array of
// {id, name}-shaped objects and always produces a flat string list, so the
// <select> below never breaks on whichever shape the API actually sends.
const listOf = (res) => (Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);

// Original name -> Arabic name, for showing only: the original stays the value
// that is selected, matched and sent.
const arabicNames = (res) =>
  Object.fromEntries(
    listOf(res)
      .filter((item) => item && typeof item === 'object' && asText(item.name_ar))
      .map((item) => [item.name ?? item.title, item.name_ar]),
  );

const normalizeNameList = (res) => {
  const list = listOf(res);
  return list
    .map((item) => (typeof item === 'string' ? item : item?.name ?? item?.title ?? null))
    .filter(Boolean);
};

const ACADEMIC_LEVELS = [
  { value: 'first_year', label: 'First year' },
  { value: 'second_year', label: 'Second year' },
  { value: 'third_year', label: 'Third year' },
  { value: 'fourth_year', label: 'Fourth year' },
  { value: 'fifth_year', label: 'Fifth year' },
  { value: 'graduate', label: 'Graduate' },
];

const CURRENT_YEAR = new Date().getFullYear();
// This is an *expected* graduation, so it can only be this year or later — a
// year in the past is not an expectation, it is a date that has already
// happened (and the backend rejects it). Graduates do not get this field at
// all: they have already finished, so there is nothing to expect.
const GRADUATION_YEARS = Array.from({ length: 7 }, (_, i) => CURRENT_YEAR + i);

// Steps shown in the sidebar. This screen is always "Profile Setup" (step
// 3) - Account and Email Verification are already done by the time a
// learner reaches here, and Assessment comes right after.
const STEPS = [
  { label: 'Account', status: 'done' },
  { label: 'Email Verification', status: 'done' },
  { label: 'Profile Setup', status: 'active' },
  { label: 'Assessment', status: 'upcoming' },
];

const AvatarIcon = () => (
  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <circle cx="12" cy="8" r="3.4" />
    <path d="M5 20c0-3.6 3.1-6.2 7-6.2s7 2.6 7 6.2" strokeLinecap="round" />
  </svg>
);

const CheckIcon = () => (
  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
    <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * Learner Profile Setup — sits between email verification and the
 * readiness assessment in the registration wizard (see RegisterWizard.jsx).
 * Talks to the learner profile endpoints documented in
 * api_endpoints_render.md (POST/GET/PUT /api/v1/profile, role:learner only,
 * requires a bearer token - the wizard makes sure one exists before
 * routing here).
 *
 * `onComplete` fires after a successful save (there's no Assessment page
 * in this codebase yet, so the wizard currently sends the learner home).
 * `onSkip` fires for "Save and complete later" - we still make a
 * best-effort save of whatever was filled in, but never block navigation
 * on it.
 */
/**
 * Formats an API error into a single string for display. Laravel returns
 * *all* failing fields in `errors` at once (not just the first), so when
 * the request body doesn't match the backend's contract we show every
 * failing field's message together - that surfaces every mismatch in one
 * round trip instead of a slow whack-a-mole across repeated submits.
 */
const formatApiError = (err) => {
  if (err.errors && Object.keys(err.errors).length > 0) {
    return Object.values(err.errors)
      .flat()
      .join(' ');
  }
  return err.message || L("Something went wrong while saving your profile.");
};

const LearnerProfileSetup = ({ onComplete, onSkip }) => {
  const { lang } = useI18n(); // re-render when the language changes
  const [namesAr, setNamesAr] = useState({});
  const labelOf = (name) => (lang === 'ar' ? namesAr[name] : '') || name;
  const [university, setUniversity] = useState('');
  const [universityOther, setUniversityOther] = useState('');
  // The learner's own university/student ID number (their matriculation
  // number), typed in directly - separate from the university's name.
  const [studentId, setStudentId] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [specializationOther, setSpecializationOther] = useState('');
  const [careerRoleId, setCareerRoleId] = useState('');
  const [careerRoles, setCareerRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [rolesError, setRolesError] = useState('');
  const [specializationRows, setSpecializationRows] = useState([]);
  const [academicLevel, setAcademicLevel] = useState('');
  const [expectedGraduation, setExpectedGraduation] = useState('');
  const [bio, setBio] = useState('');
  const [isPublic, setIsPublic] = useState(false);

  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSkipping, setIsSkipping] = useState(false);
  const [error, setError] = useState('');

  // Reference data (GET /api/v1/reference/*, see api.js) - public, no
  // token required. Falls back to the static lists above if the backend
  // is unreachable, so this screen never gets stuck with empty dropdowns.
  // Universities are listed ONLY after a country is chosen (scoped to it).
  const [universities, setUniversities] = useState([]);
  const [universitiesError, setUniversitiesError] = useState('');
  const universitiesRequest = useRef(0);
  const [specializations, setSpecializations] = useState(FALLBACK_SPECIALIZATIONS);
  const [countries, setCountries] = useState(FALLBACK_COUNTRIES);
  // name (lower-cased) -> { id, iso2 } from GET /reference/countries. The
  // universities endpoint is keyed by the country's id, so the name picked
  // in the dropdown has to be translated to it before calling the API.
  const countryKeys = useRef(new Map());
  // Country -> University coupling: picking a country re-fetches the
  // University dropdown scoped to it via
  // GET /api/v1/reference/countries/{country}/universities (see api.js).
  // Left unset ("All countries"), the full unfiltered university list is
  // shown instead. This is purely a UI filter - `country` is never sent to
  // POST /api/v1/profile (no such field in that confirmed contract).
  const [country, setCountry] = useState('');
  const [universitiesLoading, setUniversitiesLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [specRes, countryRes] = await Promise.all([
          getSpecializations(),
          getCountries(),
        ]);
        if (cancelled) return;
        const specList = normalizeNameList(specRes);
        const rawSpecs = Array.isArray(specRes?.data) ? specRes.data : Array.isArray(specRes) ? specRes : [];
        setSpecializationRows(rawSpecs.filter((item) => item && typeof item === 'object' && item.id != null));
        setNamesAr((prev) => ({ ...prev, ...arabicNames(specRes), ...arabicNames(countryRes) }));
        const countryList = normalizeNameList(countryRes);
        if (specList.length) setSpecializations([...specList, 'Other']);
        if (countryList.length) setCountries(mergeCountries(countryList));
        const rawCountries = Array.isArray(countryRes?.data) ? countryRes.data : Array.isArray(countryRes) ? countryRes : [];
        const keys = new Map();
        rawCountries.forEach((c) => {
          if (c && typeof c === 'object' && c.name) keys.set(String(c.name).trim().toLowerCase(), { id: c.id, iso2: c.iso2 });
        });
        countryKeys.current = keys;
      } catch {
        // Reference endpoints unreachable - keep the fallback lists above.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedSpecializationId = specializationRows.find((item) =>
    String(item.name ?? item.title).trim().toLowerCase() === specialization.trim().toLowerCase())?.id;

  useEffect(() => {
    if (!specialization) return undefined;
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRolesLoading(true);
    // Custom specializations have no reference id, so offer all approved roles.
    getCareerRoles({ page: 1, perPage: 100, specializationId: selectedSpecializationId })
      .then((res) => {
        if (!active) return;
        const data = unwrapApiData(res);
        const rows = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
        setCareerRoles(rows.filter((role) => role?.id != null && (!role.status || role.status === 'approved')));
        setRolesError('');
      })
      .catch(() => {
        if (active) { setCareerRoles([]); setRolesError(L("Could not load career roles. Please try again.")); }
      })
      .finally(() => { if (active) setRolesLoading(false); });
    return () => { active = false; };
  }, [specialization, selectedSpecializationId]);

  // Re-fetches the university list scoped to the chosen country and drops
  // whatever was previously selected if it doesn't exist in the new list
  // (so the form never silently keeps an out-of-country university
  // selected). Best effort - a failed/empty response just leaves the
  // current (unfiltered) list in place instead of blocking the field.
  const handleCountryChange = async (value) => {
    setCountry(value);
    setUniversitiesError('');
    // A different country means a different list: clear the old choice.
    setUniversity('');
    setUniversityOther('');
    setUniversities([]);
    if (!value) return;

    const requestId = ++universitiesRequest.current;
    setUniversitiesLoading(true);
    try {
      // Prefer the numeric id (what the backend route binds on); fall back
      // to the ISO code, then to the plain name for countries that only
      // exist in the static fallback list.
      const known = countryKeys.current.get(String(value).trim().toLowerCase());
      const res = await getUniversitiesByCountry(known?.id ?? known?.iso2 ?? value);
      if (requestId !== universitiesRequest.current) return; // stale response
      const list = normalizeNameList(res);
      setNamesAr((prev) => ({ ...prev, ...arabicNames(res) }));
      setUniversities([...list, 'Other']);
    } catch {
      if (requestId !== universitiesRequest.current) return;
      setUniversities(['Other']);
      setUniversitiesError(L("Could not load universities for this country. Choose \"Other\" to type yours."));
    } finally {
      if (requestId === universitiesRequest.current) setUniversitiesLoading(false);
    }
  };

  // Best-effort prefill in case the learner already started (or fully
  // completed) their profile in an earlier session. A missing profile
  // (404) or any other failure is expected/harmless here - we just start
  // from a blank form.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getProfile();
        const data = res?.data || res || {};
        if (cancelled || !data) return;
        if (data.university_name) { setUniversity(data.university_name); setUniversities((prev) => (prev.length ? prev : [data.university_name, 'Other'])); }
        if (data.student_university_number) setStudentId(String(data.student_university_number));
        if (data.specialization) setSpecialization(data.specialization);
        if (data.primary_career_role_id) setCareerRoleId(String(data.primary_career_role_id));
        if (data.academic_level) setAcademicLevel(data.academic_level);
        if (data.expected_graduation) setExpectedGraduation(String(data.expected_graduation));
        if (data.bio) setBio(data.bio);
        if (typeof data.visibility === 'string') setIsPublic(data.visibility === 'public');
      } catch {
        // No existing profile yet (or not reachable) - that's fine, the
        // learner is filling this in for the first time.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const resolvedUniversity = university === 'Other' ? universityOther.trim() : university;
  const resolvedSpecialization = specialization === 'Other' ? specializationOther.trim() : specialization;

  // A graduate has already finished, so there is no expected graduation to
  // ask for: the field is hidden and not required.
  const isGraduate = academicLevel === 'graduate';

  const requiredFields = [
    resolvedUniversity,
    studentId.trim(),
    resolvedSpecialization,
    academicLevel,
    isGraduate ? 'n/a' : expectedGraduation,
  ];
  const filledRequiredCount = requiredFields.filter(Boolean).length;
  const isComplete = filledRequiredCount === requiredFields.length;

  // Every required field plus the visibility toggle counts for an equal share
  // of the progress bar. Bio is optional and doesn't affect completion.
  const completionPct = Math.round(((filledRequiredCount + (isPublic ? 1 : 0)) / (requiredFields.length + 1)) * 100);

  const markTouched = () => {
    if (!touched) setTouched(true);
  };

  const buildPayload = () =>
    buildProfilePayload({
      university: resolvedUniversity,
      studentId: studentId.trim(),
      specialization: resolvedSpecialization,
      academicLevel,
      expectedGraduation: isGraduate ? null : expectedGraduation,
      bio,
      isPublic,
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    markTouched();
    if (!isComplete) {
      setError(L("Please fill in all required fields before continuing."));
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await createProfile(buildPayload());
      await updateProfile({ primary_career_role_id: careerRoleId ? Number(careerRoleId) : null });
      if (typeof onComplete === 'function') onComplete();
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveLater = async () => {
    setIsSkipping(true);
    const hasAnyInput = filledRequiredCount > 0 || bio.trim() || isPublic;
    if (hasAnyInput) {
      try {
        await createProfile(buildPayload());
        await updateProfile({ primary_career_role_id: careerRoleId ? Number(careerRoleId) : null });
      } catch {
        // Best effort only - we never want an incomplete/invalid partial
        // save to trap someone on this screen when they've asked to leave.
      }
    }
    setIsSkipping(false);
    if (typeof onSkip === 'function') onSkip();
  };

  return (
    <div className="profile-setup-wrapper">
      <div className="profile-setup-card">
        <div className="profile-setup-sidebar">
          <div className="profile-setup-brand">SkillSpan</div>

          <div className="profile-setup-avatar-box">
            <span className="profile-setup-dot dot-1" />
            <span className="profile-setup-dot dot-2" />
            <span className="profile-setup-dot dot-3" />
            <div className="profile-setup-avatar-circle">
              <AvatarIcon />
            </div>
          </div>

          <h2 className="profile-setup-heading">{L("Build Your Professional Profile")}</h2>
          <p className="profile-setup-desc">
            {L("Complete your profile to unlock your personalized learning journey and continue to the assessment.")}
          </p>

          <ul className="profile-setup-steps">
            {STEPS.map((step, index) => (
              <li key={step.label} className={`profile-setup-step ${step.status}`}>
                <span className="profile-setup-step-marker">
                  {step.status === 'done' ? <CheckIcon /> : index + 1}
                </span>
                <span className="profile-setup-step-label">{L(step.label)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="profile-setup-form-panel">
          <h1>{L("Complete Your Profile")}</h1>
          <p>{L("Tell us about yourself so we can personalize your SkillSpan journey.")}</p>

          <div className="profile-setup-completion-box">
            <div className="profile-setup-completion-row">
              <span className="profile-setup-completion-label">{L("Profile completion")}</span>
              <span className="profile-setup-completion-pct">{completionPct}{L("% Complete")}</span>
            </div>
            <div className="profile-setup-progress-track">
              <div className="profile-setup-progress-fill" style={{ width: `${completionPct}%` }} />
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="profile-setup-field">
              <label>{L("Country")}<span className="required-star">*</span></label>
              <SearchableSelect
                options={countries}
                getOptionLabel={labelOf}
                value={country}
                onChange={handleCountryChange}
                placeholder={L("Select your country")}
                searchPlaceholder="Search countries…"
              />
              <span style={{ fontSize: '12px', color: '#64748b', marginTop: '4px', display: 'block' }}>
                {L("Choose your country first - the University list shows only universities in that country.")}
              </span>
            </div>

            <div className={`profile-setup-field ${touched && !resolvedUniversity ? 'field-error' : ''}`}>
              <label>
                {L("University")}<span className="required-star">*</span>
              </label>
              <SearchableSelect
                options={universities}
                getOptionLabel={labelOf}
                value={university}
                onChange={(value) => {
                  setUniversity(value);
                  setUniversityOther('');
                  markTouched();
                }}
                placeholder={country || university ? L("Select your university") : L("Select a country first")}
                searchPlaceholder="Search universities, or type yours…"
                disabled={!country && !university}
                loading={universitiesLoading}
                hasError={touched && !resolvedUniversity}
                // The reference list is not exhaustive: a learner whose
                // university is missing types its name and picks it.
                allowCustom
                customLabel={(text) => L("Use \"{a}\"", { a: text })}
              />
              {universitiesError && (
                <span role="alert" style={{ fontSize: '12px', color: '#b91c1c', marginTop: '4px', display: 'block' }}>
                  {universitiesError}
                </span>
              )}
              {university === 'Other' && (
                <input
                  type="text"
                  placeholder={L("Enter your university name")}
                  value={universityOther}
                  onChange={(e) => setUniversityOther(e.target.value)}
                  style={{ marginTop: '10px' }}
                />
              )}
            </div>

            <div className={`profile-setup-field ${touched && !studentId.trim() ? 'field-error' : ''}`}>
              <label>
                {L("Student ID")}<span className="required-star">*</span>
              </label>
              <input
                type="text"
                placeholder={L("Enter your student ID number")}
                value={studentId}
                onChange={(e) => {
                  setStudentId(e.target.value);
                  markTouched();
                }}
              />
            </div>

            <div className="profile-setup-row">
              <div className={`profile-setup-field ${touched && !resolvedSpecialization ? 'field-error' : ''}`}>
                <label>
                  {L("Specialization")}<span className="required-star">*</span>
                </label>
                <SearchableSelect
                  options={specializations}
                  getOptionLabel={labelOf}
                  value={specialization}
                  onChange={(value) => {
                    setSpecialization(value);
                    setCareerRoleId('');
                    setCareerRoles([]);
                    markTouched();
                  }}
                  placeholder={L("Select your specialization")}
                  searchPlaceholder="Search specializations…"
                  hasError={touched && !resolvedSpecialization}
                />
                {specialization === 'Other' && (
                  <input
                    type="text"
                    placeholder={L("Enter your specialization")}
                    value={specializationOther}
                    onChange={(e) => setSpecializationOther(e.target.value)}
                    style={{ marginTop: '10px' }}
                  />
                )}
              </div>
              <div className="profile-setup-field">
                <label htmlFor="profile-career-role">{L("Career Role")}</label>
                <select
                  id="profile-career-role"
                  value={careerRoleId}
                  disabled={!resolvedSpecialization || rolesLoading}
                  onChange={(e) => setCareerRoleId(e.target.value)}
                >
                  <option value="">
                    {!resolvedSpecialization ? L("Select a specialization first") : rolesLoading ? L("Loading career roles…") : L("Select your career role")}
                  </option>
                  {careerRoles.map((role) => (
                    <option key={role.id} value={role.id}>{(lang === 'ar' && asText(role.name_ar)) || localizedField(role, 'title', lang) || role.name || role.role_title}</option>
                  ))}
                </select>
                {rolesError && <span role="alert" className="profile-setup-role-error">{rolesError}</span>}
                {!rolesLoading && !rolesError && resolvedSpecialization && careerRoles.length === 0 && (
                  <span className="profile-setup-role-error">{L("No career roles are available for this specialization yet.")}</span>
                )}
              </div>
            </div>

            <div className="profile-setup-row">
              <div
                className={`profile-setup-field ${touched && !academicLevel ? 'field-error' : ''}`}
                style={isGraduate ? { gridColumn: '1 / -1' } : undefined}
              >
                <label>
                  {L("Academic Level")}<span className="required-star">*</span>
                </label>
                <select
                  value={academicLevel}
                  onChange={(e) => {
                    const next = e.target.value;
                    setAcademicLevel(next);
                    // A graduate has no expected graduation; drop any year that
                    // was picked while the field was still on screen.
                    if (next === 'graduate') setExpectedGraduation('');
                    markTouched();
                  }}
                >
                  <option value="">{L("Select level")}</option>
                  {ACADEMIC_LEVELS.map((lvl) => (
                    <option key={lvl.value} value={lvl.value}>
                      {L(lvl.label)}
                    </option>
                  ))}
                </select>
              </div>

              {!isGraduate && (
                <div
                  className={`profile-setup-field ${touched && !expectedGraduation ? 'field-error' : ''}`}
                >
                  <label>
                    {L("Expected Graduation")}<span className="required-star">*</span>
                  </label>
                  <select
                    value={expectedGraduation}
                    onChange={(e) => {
                      setExpectedGraduation(e.target.value);
                      markTouched();
                    }}
                  >
                    <option value="">{L("Select year")}</option>
                    {GRADUATION_YEARS.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="profile-setup-field">
              <label>{L("Short Bio (optional)")}</label>
              <textarea
                placeholder={L("Tell us briefly about yourself, your interests, or your career goals...")}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <div className="profile-setup-visibility">
              <div className="profile-setup-visibility-text">
                <strong>{L("Profile Visibility")}</strong>
                <span>{L("Allow companies and educational institutions to view your professional profile.")}</span>
              </div>
              <div className="profile-setup-visibility-toggle">
                <span>{L("Public")}</span>
                <button
                  type="button"
                  className={`profile-setup-switch ${isPublic ? 'on' : ''}`}
                  role="switch"
                  aria-checked={isPublic}
                  aria-label={L("Profile visibility")}
                  onClick={() => setIsPublic((prev) => !prev)}
                >
                  <span className="profile-setup-switch-knob" />
                </button>
              </div>
            </div>

            {error && <div className="profile-setup-server-error">{error}</div>}

            <button type="submit" className="profile-setup-submit" disabled={!isComplete || isSubmitting}>
              {isSubmitting ? L('Saving...') : L('Proceed to Assessment →')}
            </button>
          </form>

          <button type="button" className="profile-setup-later" onClick={handleSaveLater} disabled={isSkipping}>
            {isSkipping ? L('Saving...') : L("Save and complete later")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LearnerProfileSetup;
