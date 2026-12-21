import 'package:flutter/material.dart';

class WelcomeGuide extends StatefulWidget {
  const WelcomeGuide({super.key, required this.urdu});
  final bool urdu;
  @override
  State<WelcomeGuide> createState() => _WelcomeGuideState();
}

class _WelcomeGuideState extends State<WelcomeGuide> {
  int page = 0;
  String tr(String en, String ur) => widget.urdu ? ur : en;
  @override
  Widget build(BuildContext context) {
    final splash = page == 0;
    final theme = Theme.of(context);
    final color = splash ? Colors.white : theme.colorScheme.onSurface;
    final titles = [
      'Pakistan Transparent',
      tr('Know Where Your Money Goes', 'آپ کا پیسہ کہاں خرچ ہوتا ہے؟'),
      tr('Track Every Project', 'ہر منصوبے کی پیش رفت'),
      tr('Your Voice Matters', 'آپ کی آواز اہم ہے')
    ];
    final descriptions = [
      tr('Every Rupee. Every Project. Every Citizen.',
          'ہر روپیہ۔ ہر منصوبہ۔ ہر شہری۔'),
      tr('Explore how public funds are allocated across departments, districts, and local development projects in clear, everyday terms.',
          'محکموں، اضلاع اور مقامی ترقیاتی منصوبوں کے بجٹ کی تفصیل دیکھیں۔'),
      tr('Follow physical completion, budget utilization, contractor records, and milestone timelines from approval to delivery.',
          'کام کی تکمیل، بجٹ کے استعمال، معاہدوں اور سرکاری دستاویزات پر نظر رکھیں۔'),
      tr('Report construction delays, incomplete work, or budget discrepancies directly and track every official response step by step.',
          'تاخیر، نامکمل تعمیر اور بجٹ میں فرق کی اطلاع دیں اور جواب دیکھیں۔')
    ];
    final icons = [
      Icons.account_balance,
      Icons.monitor,
      Icons.apartment,
      Icons.verified_user
    ];
    return Scaffold(
        backgroundColor:
            splash ? const Color(0xff014d35) : theme.scaffoldBackgroundColor,
        body: SafeArea(
            child: Center(
                child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 390),
                    child: LayoutBuilder(
                        builder: (context, box) => SingleChildScrollView(
                            child: ConstrainedBox(
                                constraints:
                                    BoxConstraints(minHeight: box.maxHeight),
                                child: Padding(
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 16, vertical: 24),
                                    child: Column(
                                        mainAxisAlignment:
                                            MainAxisAlignment.spaceBetween,
                                        children: [
                                          Row(
                                              mainAxisAlignment:
                                                  MainAxisAlignment
                                                      .spaceBetween,
                                              children: [
                                                IconButton(
                                                    color: color,
                                                    icon: Icon(splash
                                                        ? Icons.close
                                                        : Icons.arrow_back),
                                                    onPressed: () {
                                                      if (splash) {
                                                        Navigator.pop(context);
                                                      } else {
                                                        setState(() => page--);
                                                      }
                                                    }),
                                                Text(
                                                    splash
                                                        ? tr('Peshawar Pilot',
                                                            'پشاور پائلٹ')
                                                        : '$page / 3',
                                                    style: TextStyle(
                                                        color: color)),
                                                if (!splash)
                                                  TextButton(
                                                      onPressed: () =>
                                                          Navigator.pop(
                                                              context),
                                                      child: Text(
                                                          tr('Skip', 'چھوڑیں')))
                                              ]),
                                          Column(children: [
                                            ClipRRect(
                                                borderRadius:
                                                    BorderRadius.circular(16),
                                                child: Image.asset(
                                                    'assets/images/stitch-0${page + 1}.png',
                                                    height: splash ? 96 : 224,
                                                    width: splash
                                                        ? 96
                                                        : double.infinity,
                                                    fit: BoxFit.cover,
                                                    errorBuilder:
                                                        (_, __, ___) => Icon(
                                                            icons[page],
                                                            size: 80,
                                                            color: color))),
                                            const SizedBox(height: 24),
                                            if (!splash) ...[
                                              Card(
                                                  child: ListTile(
                                                      leading:
                                                          Icon(icons[page]),
                                                      title: Text([
                                                        '',
                                                        tr('Public spending',
                                                            'عوامی اخراجات'),
                                                        tr('Project monitoring',
                                                            'منصوبوں کی نگرانی'),
                                                        tr('Tracked Resolution Timeline',
                                                            'شکایت کی پیش رفت')
                                                      ][page]),
                                                      subtitle: Text([
                                                        '',
                                                        tr('Compare allocations and expenditure',
                                                            'بجٹ اور اخراجات کا موازنہ'),
                                                        tr('Measurements and contract records',
                                                            'پیمائش اور معاہدوں کی تفصیل'),
                                                        tr('Submit evidence with optional privacy protection.',
                                                            'رازداری کے ساتھ ثبوت جمع کریں۔')
                                                      ][page]))),
                                              const SizedBox(height: 24)
                                            ],
                                            Text(titles[page],
                                                textAlign: TextAlign.center,
                                                style: TextStyle(
                                                    color: color,
                                                    fontSize: splash ? 28 : 24,
                                                    fontWeight:
                                                        FontWeight.bold)),
                                            const SizedBox(height: 12),
                                            Text(descriptions[page],
                                                textAlign: TextAlign.center,
                                                style: TextStyle(
                                                    color: color,
                                                    fontSize: 16,
                                                    height: 1.5)),
                                          ]),
                                          Column(children: [
                                            if (splash)
                                              Text(
                                                  tr('Independent civic demonstration. Use fictional reports only.',
                                                      'مقامی آزمائش۔ صرف فرضی معلومات درج کریں۔'),
                                                  textAlign: TextAlign.center,
                                                  style:
                                                      TextStyle(color: color))
                                            else
                                              Row(
                                                  mainAxisAlignment:
                                                      MainAxisAlignment.center,
                                                  children: [
                                                    for (int i = 1; i < 4; i++)
                                                      Container(
                                                          width: i == page
                                                              ? 24
                                                              : 8,
                                                          height: 8,
                                                          margin:
                                                              const EdgeInsets
                                                                  .all(3),
                                                          decoration: BoxDecoration(
                                                              color: i == page
                                                                  ? theme
                                                                      .colorScheme
                                                                      .primary
                                                                  : theme
                                                                      .dividerColor,
                                                              borderRadius:
                                                                  BorderRadius
                                                                      .circular(
                                                                          8)))
                                                  ]),
                                            const SizedBox(height: 20),
                                            SizedBox(
                                                width: double.infinity,
                                                height: 48,
                                                child: FilledButton(
                                                    style: splash
                                                        ? FilledButton.styleFrom(
                                                            backgroundColor:
                                                                Colors.white,
                                                            foregroundColor:
                                                                const Color(
                                                                    0xff014d35))
                                                        : null,
                                                    onPressed: () {
                                                      if (page == 3) {
                                                        Navigator.pop(context);
                                                      } else {
                                                        setState(() => page++);
                                                      }
                                                    },
                                                    child: Text(splash
                                                        ? tr(
                                                            'Continue to Onboarding',
                                                            'جاری رکھیں')
                                                        : page == 3
                                                            ? tr('Get Started',
                                                                'شروع کریں')
                                                            : tr('Next',
                                                                'اگلا'))))
                                          ])
                                        ])))))))));
  }
}
