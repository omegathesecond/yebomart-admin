# Product-team phone workspace

Open `/capture` on a phone and sign in with an internal product-team account. Collector accounts land directly in the photo workspace, with their own submissions and account settings. Their workspace has no POS, shop administration or billing navigation; the API independently enforces these restrictions.

Take a clear front photo and a separate photo wherever the barcode is. Both originals save on the phone before upload, so a refresh or failed request does not erase them. Choose Read product details; background processing continues while the next product can be photographed. The review shows the recognized brand, pack size and category, plus editable name and barcode. Packaging corrections expand inline. Confirm against the package and submit. Unclear data and processing failures are visible.

The member sees Reading photos, Check details, Awaiting review, Needs changes or Published. Reviewers use the existing Barcode catalogue capture inbox to compare front, barcode and cleaned photos, then publish or return with a correction reason. Shop prices and stock remain separate.

A SUPER_ADMIN opens `/product-team` to create or disable collector accounts. Create an individual email/password account for each member and share access privately. No welcome message is sent automatically. Members can change their password in Your account.

Deploy the companion API and its `20261207120000_phone_product_team` migration first. This frontend does not create accounts or submit captures until a user explicitly invokes those actions. There is no new mobile package or APK; this is the phone web interface. Real-device camera, network and real-package classification acceptance remain separate from local fixture tests.
