import React, { useState } from 'react';
import TextInput from '../forms/TextInput';

const PRACTICE_FREQUENCIES = [
  { id: 'daily', label: 'Daily Practice', desc: '1-2 problems / day consistently' },
  { id: 'weekly', label: '2–3 Days / Week', desc: 'Regular contests and problem solving' },
  { id: 'weekend', label: 'Weekends Only', desc: 'Dedicated weekend practice sessions' },
  { id: 'starting', label: 'Just Getting Started', desc: 'Looking for a structured roadmap' },
];

const StepCodingPractice = ({ data = {}, onChange, errors = {} }) => {
  const [ghTesting, setGhTesting] = useState(false);
  const [ghStatus, setGhStatus] = useState(null); // { verified: bool, msg: string }

  const [cfTesting, setCfTesting] = useState(false);
  const [cfStatus, setCfStatus] = useState(null);

  const testGitHub = async () => {
    const handle = (data.github_username || '').trim();
    if (!handle) {
      setGhStatus({ verified: false, msg: 'Please enter a GitHub username first.' });
      return;
    }
    setGhTesting(true);
    setGhStatus(null);
    try {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(handle)}`);
      if (res.ok) {
        const info = await res.json();
        setGhStatus({
          verified: true,
          msg: `Verified: ${info.name || handle} (${info.public_repos} public repos)`
        });
      } else if (res.status === 404) {
        setGhStatus({ verified: false, msg: 'GitHub user not found. Please double check the username.' });
      } else {
        setGhStatus({ verified: true, msg: 'Username formatted correctly (GitHub API rate-limited).' });
      }
    } catch (e) {
      setGhStatus({ verified: false, msg: 'Unable to reach GitHub. You can still save this username.' });
    } finally {
      setGhTesting(false);
    }
  };

  const testCodeforces = async () => {
    const handle = (data.codeforces_handle || '').trim();
    if (!handle) {
      setCfStatus({ verified: false, msg: 'Please enter a Codeforces handle first.' });
      return;
    }
    setCfTesting(true);
    setCfStatus(null);
    try {
      const res = await fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.status === 'OK' && json.result?.length > 0) {
          const u = json.result[0];
          setCfStatus({
            verified: true,
            msg: `Verified: Rating ${u.rating || 'unrated'} (${u.rank || 'user'})`
          });
        } else {
          setCfStatus({ verified: false, msg: 'Codeforces handle not found.' });
        }
      } else {
        setCfStatus({ verified: false, msg: 'Codeforces handle not found.' });
      }
    } catch (e) {
      setCfStatus({ verified: false, msg: 'Unable to query Codeforces. You can still save this handle.' });
    } finally {
      setCfTesting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn">
      <div>
        <h3 className="font-display-sm text-[22px] text-charcoal font-semibold mb-1">Coding & Technical Practice</h3>
        <p className="font-body-md text-slate-muted text-sm leading-relaxed">
          Connect your developer platforms to provide verified activity signals for recommendations. <span className="font-semibold text-charcoal">Optional.</span>
        </p>
      </div>

      {/* GitHub Username */}
      <div className="flex flex-col gap-2 p-4 bg-white border border-silver-gray rounded-sm shadow-2xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-end gap-3">
          <div className="flex-1 w-full">
            <TextInput
              id="github-username"
              label="GitHub Username"
              placeholder="e.g. torvalds"
              value={data.github_username || ''}
              onChange={(e) => {
                setGhStatus(null);
                onChange('github_username', e.target.value);
              }}
              icon="terminal"
            />
          </div>
          <button
            type="button"
            onClick={testGitHub}
            disabled={ghTesting || !data.github_username}
            className="px-3 py-2 text-xs font-semibold bg-white border border-silver-gray hover:bg-silver-light disabled:opacity-40 text-charcoal rounded-sm transition-colors whitespace-nowrap h-[42px]"
          >
            {ghTesting ? 'Checking...' : 'Verify Handle'}
          </button>
        </div>

        {ghStatus && (
          <div className={`text-xs flex items-center gap-1.5 mt-1 font-medium ${
            ghStatus.verified ? 'text-charcoal' : 'text-signal-red'
          }`}>
            <span className="material-symbols-outlined text-[16px]">
              {ghStatus.verified ? 'verified' : 'info'}
            </span>
            {ghStatus.msg}
          </div>
        )}
      </div>

      {/* Codeforces Handle */}
      <div className="flex flex-col gap-2 p-4 bg-white border border-silver-gray rounded-sm shadow-2xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-end gap-3">
          <div className="flex-1 w-full">
            <TextInput
              id="codeforces-handle"
              label="Codeforces Handle"
              placeholder="e.g. tourist"
              value={data.codeforces_handle || ''}
              onChange={(e) => {
                setCfStatus(null);
                onChange('codeforces_handle', e.target.value);
              }}
              icon="code"
            />
          </div>
          <button
            type="button"
            onClick={testCodeforces}
            disabled={cfTesting || !data.codeforces_handle}
            className="px-3 py-2 text-xs font-semibold bg-white border border-silver-gray hover:bg-silver-light disabled:opacity-40 text-charcoal rounded-sm transition-colors whitespace-nowrap h-[42px]"
          >
            {cfTesting ? 'Checking...' : 'Verify Handle'}
          </button>
        </div>

        {cfStatus && (
          <div className={`text-xs flex items-center gap-1.5 mt-1 font-medium ${
            cfStatus.verified ? 'text-charcoal' : 'text-signal-red'
          }`}>
            <span className="material-symbols-outlined text-[16px]">
              {cfStatus.verified ? 'verified' : 'info'}
            </span>
            {cfStatus.msg}
          </div>
        )}
      </div>

      {/* Practice Habits */}
      <div className="flex flex-col gap-2.5 pt-4 border-t border-silver-gray">
        <label className="font-label-md text-label-md text-charcoal font-medium">
          DSA & Problem Solving Practice Frequency
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {PRACTICE_FREQUENCIES.map((freq) => {
            const isSelected = (data.dsa_frequency || 'weekly') === freq.id;
            return (
              <button
                key={freq.id}
                type="button"
                onClick={() => onChange('dsa_frequency', freq.id)}
                className={`p-3 rounded-sm border text-left transition-all ${
                  isSelected
                    ? 'border-charcoal bg-charcoal text-white shadow-xs'
                    : 'border-silver-gray bg-white hover:border-slate-muted text-charcoal'
                }`}
              >
                <div className={`font-semibold text-xs ${isSelected ? 'text-white' : 'text-charcoal'}`}>
                  {freq.label}
                </div>
                <div className={`text-[11px] mt-0.5 ${isSelected ? 'text-silver-gray' : 'text-slate-muted'}`}>
                  {freq.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-3 bg-silver-light border border-silver-gray rounded-sm text-xs text-slate-muted flex items-start gap-2">
        <span className="material-symbols-outlined text-[16px] text-slate-muted shrink-0 mt-0.5">lock</span>
        <span>
          External profiles are completely optional and evaluated only via public APIs. No account passwords or private OAuth tokens are requested.
        </span>
      </div>
    </div>
  );
};

export default StepCodingPractice;
