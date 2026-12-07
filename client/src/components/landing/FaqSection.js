import { useState } from 'react';
import { Icon } from './Icon';

const FAQS = [
  ['What is Campus Circle?', 'Campus Circle is a student-focused marketplace where college students can buy, sell, and exchange useful academic and campus essentials.'],
  ['Who can use Campus Circle?', 'Campus Circle is designed for students who want to discover useful items within their campus community and connect with other learners.'],
  ['What items can students buy or sell?', 'Students can buy or sell textbooks, engineering tools, calculators, stationery, project materials, and other useful college essentials.'],
  ['How do I list an item?', 'Create an account, add a clear description, upload photos, set the price, and publish the listing for your campus community.'],
  ['How can I contact a seller?', 'Use the platform to message the seller, ask about the item, and negotiate a time and place to meet on campus.'],
  ['How can I stay safe during an exchange?', 'Meet in a public campus location, inspect the item before completing the exchange, and communicate clearly before making any handoff.'],
];

export default function FaqSection() {
  const [open, setOpen] = useState(0);

  return (
    <section className="sec faq-section" id="faq" aria-labelledby="faq-title">
      <div className="wrap">
        <div className="sh center">
          <span className="eb" data-rv><Icon name="msg" />FAQ</span>
          <h2 className="h2" id="faq-title" data-rv="mask">Frequently Asked Questions</h2>
        </div>
        <div className="faq" id="faqList">
          {FAQS.map(([q, a], i) => {
            const isOpen = open === i;
            return (
              <div className={`fq${isOpen ? ' open' : ''}`} data-rv style={{ '--i': Math.min(i, 3) }} key={q}>
                <h3>
                  <button
                    type="button"
                    id={`fq${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`fa${i}`}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                  >
                    <span>{q}</span>
                    <span className="pm"><Icon name="plus" /></span>
                  </button>
                </h3>
                <div className="pa" id={`fa${i}`} role="region" aria-labelledby={`fq${i}`}>
                  <div><p>{a}</p></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
