import com.android.apksig.ApkVerifier;
import java.io.File;
import java.security.MessageDigest;
import java.util.HexFormat;

public class VerifyRevaSigner {
    public static void main(String[] args) throws Exception {
        if (args.length != 2) {
            throw new IllegalArgumentException(
                "Expected APK path and SHA-256 fingerprint"
            );
        }

        var result = new ApkVerifier.Builder(
            new File(args[0])
        ).build().verify();

        if (!result.isVerified()) {
            throw new SecurityException(
                "APK signature verification failed: "
                + result.getErrors()
            );
        }

        var certificates = result.getSignerCertificates();

        if (certificates.size() != 1) {
            throw new SecurityException(
                "Unexpected signer count: "
                + certificates.size()
            );
        }

        String actual = HexFormat.of().formatHex(
            MessageDigest.getInstance("SHA-256")
                .digest(certificates.get(0).getEncoded())
        );

        System.out.println("Expected fingerprint: " + args[1]);
        System.out.println("Actual fingerprint:   " + actual);

        if (!actual.equalsIgnoreCase(args[1])) {
            throw new SecurityException(
                "Signing certificate mismatch"
            );
        }

        System.out.println(
            "Permanent Reva signing certificate VERIFIED"
        );
    }
}
