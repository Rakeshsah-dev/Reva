package com.vega

import android.annotation.TargetApi
import android.graphics.RenderEffect
import android.graphics.RuntimeShader
import android.os.Build
import android.view.View
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewGroupManager
import com.facebook.react.uimanager.ViewManager
import com.facebook.react.views.view.ReactViewGroup

@TargetApi(33)
private object RevaGlassShader {
    private const val SOURCE = """
        uniform shader backdrop;
        uniform float2 viewport;
        uniform float strength;

        half4 main(float2 p) {
            float2 center = viewport * 0.5;
            float radius = center.y;
            float2 local = p - center;

            float halfSegment = max(center.x - radius, 0.0);

            float2 axis = float2(
                clamp(local.x, -halfSegment, halfSegment),
                0.0
            );

            float2 radial = local - axis;
            float distance = length(radial);

            float2 normal = radial / max(distance, 0.001);

            float edge = smoothstep(
                radius * 0.55,
                radius,
                distance
            );

            float bend = radius * strength * edge * edge;

            float2 samplePosition = clamp(
                p - normal * bend,
                float2(0.5),
                max(viewport - 0.5, float2(0.5))
            );

            return backdrop.eval(samplePosition);
        }
    """

    fun apply(view: View) {
        if (view.width <= 0 || view.height <= 0) return
        if (!view.isHardwareAccelerated) return

        try {
            val shader = RuntimeShader(SOURCE)

            shader.setFloatUniform(
                "viewport",
                view.width.toFloat(),
                view.height.toFloat()
            )

            shader.setFloatUniform("strength", 0.20f)

            view.setRenderEffect(
                RenderEffect.createRuntimeShaderEffect(
                    shader,
                    "backdrop"
                )
            )
        } catch (_: Exception) {
            view.setRenderEffect(null)
        }
    }
}

class RevaOpticalLensManager :
    ViewGroupManager<ReactViewGroup>() {

    override fun getName() = "RevaOpticalLens"

    override fun createViewInstance(
        context: ThemedReactContext
    ): ReactViewGroup {
        val view = ReactViewGroup(context)

        view.isClickable = false
        view.isFocusable = false

        if (Build.VERSION.SDK_INT >= 33) {
            view.addOnLayoutChangeListener {
                v, left, top, right, bottom, oldLeft, oldTop, oldRight, oldBottom ->
                if (right - left != oldRight - oldLeft || bottom - top != oldBottom - oldTop) {
                    RevaGlassShader.apply(v)
                }
            }

            view.addOnAttachStateChangeListener(
                object : View.OnAttachStateChangeListener {
                    override fun onViewAttachedToWindow(v: View) {
                        v.post {
                            if (v.isAttachedToWindow) {
                                RevaGlassShader.apply(v)
                            }
                        }
                    }

                    override fun onViewDetachedFromWindow(v: View) {
                        if (Build.VERSION.SDK_INT >= 33) v.setRenderEffect(null)
                    }
                }
            )
        }

        return view
    }
}

class RevaOpticalLensPackage : ReactPackage {

    override fun createNativeModules(
        reactContext: ReactApplicationContext
    ): List<NativeModule> = emptyList()

    override fun createViewManagers(
        reactContext: ReactApplicationContext
    ): List<ViewManager<*, *>> =
        listOf(RevaOpticalLensManager())
}
