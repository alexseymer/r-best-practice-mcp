/**
 * PostHog analytics for the information page, served as /analytics.js because the Content-Security-Policy allows no
 * inline script. Only used when POSTHOG_KEY is set. The loader is the official PostHog HTML snippet, unchanged.
 */
const LOADER = String.raw`!function(t,e){var o,n,p,r;e.__SV||(window.posthog && window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}p||((p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",p.onerror=function(){p=null},(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r));var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="af cf hf df pf mf init ev iv Vf Qf ov Dh tv lv Xf zf capture Ju getExtension nv rs Kf Yf calculateEventProperties pv gv register register_once register_for_session unregister unregister_for_session bv Uf yv getFeatureFlag getFeatureFlagPayload getFeatureFlagResult getAllFeatureFlags isFeatureEnabled reloadFeatureFlags updateFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSurveysLoaded onSessionId getSurveys getActiveMatchingSurveys onActiveMatchingSurveysChanged renderSurvey displaySurvey cancelPendingSurvey canRenderSurvey canRenderSurveyAsync Wf Jf identify setPersonProperties unsetPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset wv shutdown setIdentity clearIdentity get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted markUserActivity captureException addExceptionStep captureLog startExceptionAutocapture stopExceptionAutocapture loadToolbar get_property getSessionProperty fv hv createPersonProfile setInternalOrTestUser vv xf kf opt_in_capturing opt_out_capturing Sf has_opted_in_capturing has_opted_out_capturing get_explicit_consent_status is_capturing clear_opt_in_out_capturing Sv av debug Lh xt getPageViewId captureTraceFeedback captureTraceMetric jf".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);`;

export function analyticsJs(key: string, host: string): string {
  const config = {
    api_host: host,
    defaults: '2026-08-30',
    person_profiles: 'identified_only',
    // Nothing is stored in the visitor's browser and no session is recorded.
    persistence: 'memory',
    disable_session_recording: true,
  };
  return `${LOADER}\nposthog.init(${JSON.stringify(key)}, ${JSON.stringify(config)});\n`;
}

/** The policy of the page when analytics is on. PostHog loads more bundles and sends events to its subdomains. */
export const ANALYTICS_CSP =
  "default-src 'self'; script-src 'self' https://*.posthog.com; connect-src 'self' https://*.posthog.com; " +
  "worker-src 'self' blob: data:; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
