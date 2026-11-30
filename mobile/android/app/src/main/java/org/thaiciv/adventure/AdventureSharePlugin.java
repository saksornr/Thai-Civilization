package org.thaiciv.adventure;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

@CapacitorPlugin(name = "AdventureShare")
public class AdventureSharePlugin extends Plugin {
    private static final String INSTAGRAM = "com.instagram.android";
    private static final String STORY_ACTION = "com.instagram.share.ADD_TO_STORY";

    @PluginMethod
    public void story(PluginCall call) {
        String appId = call.getString("appId", "");
        Intent intent = new Intent(STORY_ACTION).setPackage(INSTAGRAM);
        if (!appId.matches("[0-9]+")) {
            call.reject("Instagram Story sharing is unavailable.");
            return;
        }
        try {
            Uri background = saveImage(call, "background");
            intent.setDataAndType(background, "image/png");
            if (intent.resolveActivity(getContext().getPackageManager()) == null) {
                call.reject("Instagram Story sharing is unavailable.");
                return;
            }
            Uri sticker = saveImage(call, "sticker");
            intent.putExtra("source_application", appId);
            intent.putExtra("interactive_asset_uri", sticker);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getContext().grantUriPermission(INSTAGRAM, sticker, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            launch(call, intent);
        } catch (IOException | IllegalArgumentException error) {
            call.reject("Could not prepare the Story images.", error);
        }
    }

    @PluginMethod
    public void share(PluginCall call) {
        String url = call.getString("url");
        if (url != null) {
            Intent link = new Intent(Intent.ACTION_SEND).setType("text/plain");
            link.putExtra(Intent.EXTRA_TEXT, call.getString("text", "") + "\n" + url);
            launch(call, Intent.createChooser(link, "Thailand Adventure"));
            return;
        }
        try {
            Uri image = saveImage(call, "scorecard");
            Intent intent = new Intent(Intent.ACTION_SEND).setType("image/png");
            intent.putExtra(Intent.EXTRA_STREAM, image);
            intent.setClipData(ClipData.newRawUri("Thailand Adventure", image));
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            launch(call, Intent.createChooser(intent, "Thailand Adventure"));
        } catch (IOException | IllegalArgumentException error) {
            call.reject("Could not prepare the scorecard.", error);
        }
    }

    @PluginMethod
    public void copy(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            ClipboardManager clipboard = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
            clipboard.setPrimaryClip(ClipData.newPlainText("Thailand Adventure", call.getString("text", "")));
            call.resolve();
        });
    }

    private Uri saveImage(PluginCall call, String key) throws IOException {
        byte[] bytes = Base64.decode(call.getString(key, ""), Base64.DEFAULT);
        if (bytes.length == 0) throw new IOException("Missing image");
        File folder = new File(getContext().getCacheDir(), "scorecards");
        if (!folder.mkdirs() && !folder.isDirectory()) throw new IOException("Could not create scorecard cache");
        File[] expired = folder.listFiles(file -> file.lastModified() < System.currentTimeMillis() - 86_400_000L);
        if (expired != null) for (File file : expired) file.delete();
        File image = File.createTempFile(key + "-", ".png", folder);
        try (FileOutputStream stream = new FileOutputStream(image)) {
            stream.write(bytes);
        }
        return FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", image);
    }

    private void launch(PluginCall call, Intent intent) {
        getActivity().runOnUiThread(() -> {
            try {
                getActivity().startActivity(intent);
                call.resolve();
            } catch (RuntimeException error) {
                call.reject("Could not open the sharing app.", error);
            }
        });
    }
}
