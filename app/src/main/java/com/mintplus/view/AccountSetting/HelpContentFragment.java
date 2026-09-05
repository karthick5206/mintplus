package com.mintplus.view.AccountSetting;

import android.os.Bundle;
import android.text.method.ScrollingMovementMethod;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.fragment.app.Fragment;

import com.mintplus.R;

import butterknife.ButterKnife;

public class HelpContentFragment extends Fragment {


    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_helpcontent, container, false);
        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {
        AppCompatTextView aContentView = getView().findViewById(R.id.content);
        aContentView.setMovementMethod(new ScrollingMovementMethod());

        if (getArguments().getString("content").equalsIgnoreCase("About Us")) {
            aContentView.setText("Mint+ app is to enable the retail sales for the items marketed by CIRCLE. This app will enable customers to identify the native ingredients for our household kitchen cabinets and ensuring that the native tastes linger in everyone’s taste buds. This app will allow customers to choose the items from our inventory and the items will be door delivered ");
        } else if (getArguments().getString("content").equalsIgnoreCase("Contact us")) {
            aContentView.setText("Circle\n" +
                    "Business Development Manage\n" +
                    "Contact: +91 9444907658\n" +
                    "Email: mintplus.circle@gmail.com\n" +
                    "Address: 7, Raghavendra nagar extension,Rajeshwari salai Perungalathur ,Chennai – 600063");
        } else if (getArguments().getString("content").equalsIgnoreCase("Privacy Policy")) {
            aContentView.setText("CIRCLE built the Mint+ app as a Commercial app. This SERVICE is provided by CIRCLE and is intended for use as is.\n" +
                    "This page is used to inform visitors regarding our policies with the collection, use, and disclosure of Personal Information if anyone decided to use our Service.\n" +
                    "If you choose to use our Service, then you agree to the collection and use of information in relation to this policy. The Personal Information that we collect is used for providing and improving the Service. We will not use or share your information with anyone except as described in this Privacy Policy.\n" +
                    "The terms used in this Privacy Policy have the same meanings as in our Terms and Conditions, which is accessible at Mint+ unless otherwise defined in this Privacy Policy.\n" +
                    "\nInformation Collection and Use\n" +
                    "\nFor a better experience, while using our Service, we may require you to provide us with certain personally identifiable information. The information that we request will be retained by us and used as described in this privacy policy.\n" +
                    "Log Data\n" +
                    "We want to inform you that whenever you use our Service, in a case of an error in the app we collect data and information (through third party products) on your phone called Log Data. This Log Data may include information such as your device Internet Protocol (“IP”) address, device name, operating system version, the configuration of the app when utilizing our Service, the time and date of your use of the Service, and other statistics.\n" +
                    "\nCookies\n" +
                    "\nCookies are files with a small amount of data that are commonly used as anonymous unique identifiers. These are sent to your browser from the websites that you visit and are stored on your device's internal memory.\n" +
                    "This Service does not use these “cookies” explicitly. However, the app may use third party code and libraries that use “cookies” to collect information and improve their services. You have the option to either accept or refuse these cookies and know when a cookie is being sent to your device. If you choose to refuse our cookies, you may not be able to use some portions of this Service.\n" +
                    "\nService Providers\n" +
                    "\nWe may employ third-party companies and individuals due to the following reasons:\n" +
                    "•\tTo facilitate our Service;\n" +
                    "•\tTo provide the Service on our behalf;\n" +
                    "•\tTo perform Service-related services; or\n" +
                    "•\tTo assist us in analyzing how our Service is used.\n" +
                    "We want to inform users of this Service that these third parties have access to your Personal Information. The reason is to perform the tasks assigned to them on our behalf. However, they are obligated not to disclose or use the information for any other purpose.\n" +
                    "\nSecurity\n" +
                    "\nWe value your trust in providing us your Personal Information, thus we are striving to use commercially acceptable means of protecting it. But remember that no method of transmission over the internet, or method of electronic storage is 100% secure and reliable, and we cannot guarantee its absolute security.\n" +
                    "\nLinks to Other Sites\n" +
                    "\nThis Service may contain links to other sites. If you click on a third-party link, you will be directed to that site. Note that these external sites are not operated by us. Therefore, we strongly advise you to review the Privacy Policy of these websites. We have no control over and assume no responsibility for the content, privacy policies, or practices of any third-party sites or services.\n" +
                    "\nChildren’s Privacy\n" +
                    "\nThese Services do not address anyone under the age of 13. We do not knowingly collect personally identifiable information from children under 13 years of age. In the case we discover that a child under 13 has provided us with personal information, we immediately delete this from our servers. If you are a parent or guardian and you are aware that your child has provided us with personal information, please contact us so that we will be able to do necessary actions.\n" +
                    "\nChanges to This Privacy Policy\n" +
                    "\nWe may update our Privacy Policy from time to time. Thus, you are advised to review this page periodically for any changes. We will notify you of any changes by posting the new Privacy Policy on this page.\n" +
                    "This policy is effective as of 2021-09-29");
        } else if (getArguments().getString("content").equalsIgnoreCase("TERMS & CONDITIONS")) {
            aContentView.setText("RETURN AND EXCHANGE POLICY\n" +
                    "\n" +
                    "Business Company (referred to as either \"the Company\", \"We\", \"Us\" or \"Our\" in this Agreement) refers to CIRCLE Located at CIRCLE,7, Raghavendra nagar extension,Rajeshwari salai Perungalathur ,Chennai  600063, IN.\n" +
                    "Goods refer to the items offered for sale on the Service.\n" +
                    "Orders mean a request by You to purchase Goods from Us.\n" +
                    "Service refers to the Website.\n" +
                    "Website refers to My Site, accessible from https://play.google.com/store/apps/details?id=com.mintplus&hl=en\n" +
                    "You means the individual accessing or using the Service, or the company, or other legal entity on behalf of which such individual is accessing or using the Service, as applicable.\n" +
                    "\nGENERAL RETURN/CANCEL POLICY\n" +
                    "\nWe want you to be happy with your purchase. If you are not completely satisfied, you can return the product to us and we will either repair/replace it, or credit your account. You are eligible for a REFUND or EXCHANGE which are subject to the below terms:\n" +
                    "If the product will be refunded, returned, or exchanged there will be charge on Shipping Fee (will be intimated through email), which would be applied through a total reduced refund or credit.\n" +
                    "Products that are bought from the Physical Stores canâ€™t be returned. All Items are eligible for return and would be processed if conditions are met.\n" +
                    "You are always required to ship back the items by following the shipping instruction:\n" +
                    "Send the items by courier or postal to address 7, Raghavendra nagar extension,Rajeshwari salai Perungalathur ,Chennai â€“ 600063\n" +
                    "\nREFUND POLICY\n" +
                    "\nIn order to be eligible for a refund, you have to return the goods within 7 days of your purchase. If the product is damaged in any way, or you have initiated the return after 7 days have passed, you will not be eligible for a refund.\n" +
                    "In order for the product to be eligible for a Refund, make sure these conditions are met:\n" +
                    "•\tProduct must be returned in its original packaging\n" +
                    "•\tProduct wasn't used or damaged\n" +
                    "•\tProduct must include original tags (if applicable)\n" +
                    "•\tProduct must have the receipt or proof of purchase\n" +
                    "After we receive your product, our team of professionals will inspect it and process your refund. The money will be refunded to the Original Payment Method youâ€™ve used during the purchase. If the payment was made thru bank the following information are needed to be provided:\n" +
                    "Full name Bank Account number IFSC Code Branch name and city\n" +
                    "\nEXCHANGE POLICY\n" +
                    "\nProduct can be exchanged for a different size or color variation, provided that such variation is available. Customers are allowed to exchange for item within 7 days. Exchanges exceeding 7 days will not be processed.\n" +
                    "In order to be eligible for exchanges make sure that these following conditions are met:\n" +
                    "You are required to ship back the product for the item to be inspected and replaced.\n" +
                    "You exchanged product will be processed Once items are received and conditions confirmed.\n" +
                    "You are given the rights to exchange the item, One time. Provided that all conditions in Exchange Policy are met.\n" +
                    ".\n" +
                    "\nHOW TO INITIATE A RETURN\n" +
                    "\nIf you have a request for Return, Refund or Exchange and if you have further clarification and questions, Please do not hesitate to contact us through our:\n" +
                    "Email Address: mintplus.circle@gmail.com\n" +
                    "You will be updated for their Return Status through their EMAIL, PHONE, and SMS provided that all contact information is recorded to us.");

        }
    }
}

