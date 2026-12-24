/** English strings: privacy policy. Merged into `translation` in src/lib/i18n.ts. */
export const enLegal = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated: {{date}}',
    intro:
      'Sunju helps schools, parents and drivers in India get children to and from school safely. This policy explains what information we collect, why, who we share it with, and the choices you have. It is written to meet the Digital Personal Data Protection Act, 2023 (DPDP Act).',
    contents: 'On this page',
    sections: {
      collect: {
        title: 'Information we collect',
        intro: 'We only collect what the service needs to work:',
        bullets: {
          account: 'Account details: name, email address, mobile number and your role (parent, driver, teacher or school staff).',
          children:
            "Children's details added by a parent or the school: name, date of birth, school, class and section, bus route and stop, blood group, emergency contact and, if added, an insurance policy.",
          school: 'School records: attendance, exam marks, and teacher comments that the school chooses to share with the parent.',
          trips: 'Trip records: boarding and drop events, QR code scans, arrival confirmations and SOS alerts.',
          location: 'Location: the position of the school bus during an active trip (see "Location" below).',
          payments:
            'Payments: amounts, invoices and payment status. Card, UPI and bank details are entered on Razorpay and never reach or stay on our servers.',
          device:
            'Device and app data: a push-notification token, app version and, if crash reporting is enabled, error reports that exclude personal details.',
          logs: 'Security logs: IP address, request IDs and an audit trail of who viewed or changed records.',
        },
      },
      location: {
        title: 'Location',
        intro: 'Location is the core of bus tracking, so we explain it separately:',
        bullets: {
          driver:
            "The driver app collects the phone's precise location, including in the background, only while a trip the driver has started is in progress. Collection stops when the trip ends or the driver stops sharing.",
          notice: 'While location is being shared, the driver sees a permanent notification saying so.',
          bus: 'Buses fitted with a GPS device send their position directly to our servers.',
          parents: "We do not collect the location of parents' or children's phones.",
          use: 'Bus location is used only to show live tracking, estimate arrival times and send pickup, drop and delay alerts. It is never sold or used for advertising.',
        },
      },
      children: {
        title: "Children's data",
        intro: 'Most of the data in Sunju is about children, so we hold it to a higher standard:',
        bullets: {
          consent:
            "We process a child's data only with the verifiable consent of a parent or lawful guardian, as the DPDP Act requires. Schools collect this consent when they enrol a child, and guardians can confirm it through the consent link we send.",
          noAds: 'There is no advertising in Sunju, and we do not track, profile or monitor the behaviour of children for any purpose other than transport safety.',
          access: "A child's record is visible only to the child's linked guardians, the child's school and, for transport details, the assigned driver.",
          noSale: 'We never sell personal data.',
        },
      },
      use: {
        title: 'How we use information',
        bullets: {
          service: 'To run live tracking, attendance, safe-arrival confirmation, alerts and payments.',
          safety: 'To handle SOS alerts and safety incidents, and to check driver documents.',
          support: 'To answer grievances and support requests.',
          security: 'To keep accounts secure and prevent fraud and misuse.',
          legal: 'To meet legal obligations, such as keeping payment records required by tax law.',
        },
      },
      sharing: {
        title: 'Who we share information with',
        intro: 'We share information only as needed to provide the service:',
        bullets: {
          school: "Your child's school and its staff, for the classes and buses they manage.",
          guardians: 'Other guardians you or the school link to your child.',
          processors:
            'Service providers who process data on our behalf under contract: Oracle Cloud (hosting), Cloudflare (website delivery), Twilio (SMS and calls), our email provider, Razorpay (payments), Google Firebase (push notifications), OpenStreetMap tile servers (map images) and, if enabled, Sentry (crash reports).',
          law: 'Government or law enforcement authorities, only when the law requires it.',
        },
      },
      retention: {
        title: 'How long we keep information',
        body:
          'We keep information while your account is active or while your school uses Sunju. When an account is deleted or a school leaves, we delete or anonymise its personal data, except records we must keep by law (for example, payment records for tax purposes), which are deleted once that period ends.',
      },
      security: {
        title: 'How we protect information',
        body:
          'All traffic is encrypted with HTTPS. Passwords are stored only as secure hashes, and common or breached passwords are rejected. Access is limited by role and by school, sessions expire and are revoked on logout or password change, and access to records is audit-logged.',
      },
      rights: {
        title: 'Your rights',
        intro: 'Under the DPDP Act you can:',
        bullets: {
          access: 'Ask for a summary of the personal data we hold about you or your child.',
          correct: 'Ask us to correct or complete inaccurate data.',
          erase: 'Ask us to delete your data or your account.',
          withdraw: 'Withdraw consent at any time. Withdrawal does not affect processing that already took place.',
          grievance: 'Raise a grievance with us and, if you are not satisfied with our response, complain to the Data Protection Board of India.',
          nominate: 'Nominate a person to exercise these rights on your behalf in case of death or incapacity.',
        },
      },
      deletion: {
        title: 'Deleting your account',
        body:
          'To delete your account and its data, raise a request from Grievances in the app (or on the website after signing in), or write to us at the contact below. We confirm your identity, then delete or anonymise the account within 30 days, except records the law requires us to keep.',
      },
      changes: {
        title: 'Changes to this policy',
        body: 'If we make material changes, we will tell you in the app before they take effect. The date at the top shows when this policy last changed.',
      },
      contact: {
        title: 'Contact and grievances',
        body: 'For privacy questions, requests or grievances, use Grievances in the app.',
        email: 'You can also email our grievance officer:',
      },
    },
  },
};
