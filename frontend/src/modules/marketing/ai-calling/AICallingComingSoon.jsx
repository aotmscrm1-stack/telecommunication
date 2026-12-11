import React from 'react';
import { Link } from 'react-router-dom';
import { FaPhoneVolume, FaRobot, FaLanguage, FaChartLine } from 'react-icons/fa6';

const FEATURES = [
  { icon: FaRobot, title: 'AI voice agent', text: 'Calls new leads within minutes and qualifies them automatically.' },
  { icon: FaLanguage, title: 'Indian languages', text: 'Natural conversations in English, Telugu, Hindi and more.' },
  { icon: FaChartLine, title: 'Built into your CRM', text: 'Call outcomes, recordings and hot leads land straight in your pipeline.' },
];

export default function AICallingComingSoon() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-10">
      <div className="max-w-2xl w-full text-center">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center mb-5">
          <FaPhoneVolume className="w-7 h-7 text-orange-500" />
        </div>
        <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-orange-600 bg-orange-50 border border-orange-200 rounded-full px-3 py-1 mb-3">
          Coming soon
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">AI Calling</h1>
        <p className="text-slate-600 mb-8">
          We are building an AI calling agent for your CRM. It will be available as an add-on to every plan.
        </p>
        <div className="grid sm:grid-cols-3 gap-3 text-left mb-8">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="bg-white border border-slate-200 rounded-xl p-4">
              <Icon className="w-5 h-5 text-sky-600 mb-2" />
              <div className="font-semibold text-slate-900 text-sm mb-1">{title}</div>
              <div className="text-xs text-slate-600">{text}</div>
            </div>
          ))}
        </div>
        <Link
          to="/meta-leads"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700"
        >
          Go to Meta Leads
        </Link>
      </div>
    </div>
  );
}
