package io.github.ebadamohamedahmed.awab;

import android.content.Context;
import android.database.Cursor;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** ينسخ ملفًا صوتيًا يختاره المستخدم إلى مساحة التطبيق الخاصة، فيبقى يعمل حتى لو حُذف الأصل. */
final class VoiceImporter {
    static final long MAX_BYTES = 30L * 1024 * 1024;

    static final class Voice {
        final String id, name;
        final long millis;

        Voice(String id, String name, long millis) {
            this.id = id;
            this.name = name;
            this.millis = millis;
        }
    }

    private VoiceImporter() {}

    /** يُستدعى خارج الخيط الرئيسي. */
    static Voice copy(Context c, Uri uri) throws IOException {
        String id = String.valueOf(System.currentTimeMillis());
        File out = AdhanService.file(c, id);
        File dir = out.getParentFile();
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("mkdir");
        boolean ok = false;
        try {
            try (InputStream in = c.getContentResolver().openInputStream(uri); OutputStream os = new FileOutputStream(out)) {
                if (in == null) throw new IOException("open");
                byte[] buf = new byte[65536];
                long total = 0;
                for (int n; (n = in.read(buf)) > 0; ) {
                    total += n;
                    if (total > MAX_BYTES) throw new IOException("size");
                    os.write(buf, 0, n);
                }
            }
            long ms = duration(out);
            if (ms <= 0) throw new IOException("format");
            ok = true;
            return new Voice(id, name(c, uri), ms);
        } catch (SecurityException e) {
            throw new IOException(e);
        } finally {
            if (!ok) out.delete();
        }
    }

    private static long duration(File f) throws IOException {
        MediaMetadataRetriever r = new MediaMetadataRetriever();
        try {
            r.setDataSource(f.getPath());
            String has = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_HAS_AUDIO);
            String ms = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION);
            return has == null || ms == null ? 0 : Long.parseLong(ms);
        } catch (RuntimeException e) {
            return 0; // ليس ملفًا صوتيًا مفهومًا
        } finally {
            r.release();
        }
    }

    private static String name(Context c, Uri uri) {
        try (Cursor q = c.getContentResolver().query(uri, new String[] {OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (q != null && q.moveToFirst() && q.getString(0) != null) return q.getString(0).replaceFirst("\\.[A-Za-z0-9]{2,4}$", "");
        } catch (RuntimeException ignored) {
            // مزوّد ملفات لا يعطي الاسم
        }
        return c.getString(R.string.ch_adhan);
    }
}
